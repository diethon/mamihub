import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../database/prisma.service.js';
import type { PricingSuggestionDto } from './pricing.dto.js';
import type { ComparableListing, MatchLevel } from './pricing.types.js';
import { normalizePricingText, PRICING_POLICY } from './pricing.policy.js';
import { buildMarketSearchQuery, externalReferenceMatches, modelCodes } from './external-market.validation.js';

@Injectable()
export class SimilarListingService {
  constructor(private readonly db: PrismaService, private readonly config: ConfigService) {}

  async find(input: PricingSuggestionDto): Promise<{ listings: ComparableListing[]; matchLevel: MatchLevel | null }> {
    const identity = buildMarketSearchQuery(input, '');
    const brand = identity.brand ?? '';
    const model = identity.model ?? '';
    const titleCode = modelCodes(model).length === 1 ? modelCodes(model)[0] : '';
    const tokens = [...new Set(normalizePricingText(input.name).split(' ').filter(token => token.length > 1))];
    const schema = new URL(this.config.getOrThrow<string>('DATABASE_URL')).searchParams.get('schema') ?? 'public';
    const table = (name: string) => Prisma.raw(`"${schema.replace(/"/g, '""')}"."${name}"`);
    // Rank in PostgreSQL before limiting, so recent category listings cannot crowd out exact model matches.
    // Parameterized SQL only; normalized comparisons tolerate casing and repeated spaces without a schema migration.
    const normalized = (column: string) => Prisma.sql`lower(trim(regexp_replace(normalize(coalesce(${Prisma.raw(column)}, ''), NFKC), '\\s+', ' ', 'g')))`;
    const titleMatches = tokens.length ? Prisma.join(tokens.map(token => Prisma.sql`CASE WHEN position(${token} in ${normalized('l.name')}) > 0 THEN 1 ELSE 0 END`), ' + ') : Prisma.sql`0`;
    const rows = await this.db.$queryRaw<(ComparableListing & { level: number; createdAt?: Date; sellerId?: string })[]>(Prisma.sql`
      WITH ranked AS (
        SELECT l.name, l.brand, l.model, l."categoryId", l.condition, l."usageDuration", l."hasDefects", l.price,
          l."sellerId", CASE
            WHEN ${brand} <> '' AND ${model} <> '' AND ${normalized('l.brand')} = ${brand} AND ${normalized('l.model')} = ${model} THEN 1
            WHEN l."categoryId" = ${input.categoryId} AND ${brand} <> '' AND ${normalized('l.brand')} = ${brand} THEN 2
            WHEN ${brand} = '' AND ${titleCode} <> '' AND position(${titleCode} in regexp_replace(${normalized('l.name')}, '[-_/ ]', '', 'g')) > 0 THEN 3
            WHEN l."categoryId" = ${input.categoryId} AND (${titleMatches}) >= ${Math.max(1, Math.ceil(tokens.length * PRICING_POLICY.titleOverlap))} THEN 3
            WHEN l."categoryId" = ${input.categoryId} AND l.condition::text = ${input.condition} THEN 4
            ELSE 5 END AS level, l."createdAt", l.id
        FROM ${table('Listing')} l JOIN ${table('Category')} c ON c.id = l."categoryId" JOIN ${table('User')} u ON u.id = l."sellerId"
        WHERE l.status = 'ACTIVE' AND l."deletedAt" IS NULL AND l."listingType" = 'SALE'
          AND l.price > 0 AND l.price <= ${PRICING_POLICY.maxPrice} AND c.hidden = false AND u."suspendedAt" IS NULL
          AND l."categoryId" = ${input.categoryId}
          AND (${model} = '' OR ${normalized('l.model')} = '' OR ${normalized('l.model')} = ${model}
            OR ${normalized('l.model')} = ${normalized('l.brand')}
            OR position(${model.replace(/[-_/ ]/gu, '')} in regexp_replace(${normalized('l.name')}, '[-_/ ]', '', 'g')) > 0)
      ) SELECT name, brand, model, "categoryId", condition, "usageDuration", "hasDefects", price, level, "createdAt", "sellerId"
        FROM ranked WHERE level < 5
        ORDER BY level ASC, "createdAt" DESC, id ASC LIMIT ${PRICING_POLICY.maxComparables}
    `);
    // Validate identity before picking the best tier: a rejected accessory in a
    // strong metadata tier must not hide a valid title match in the next tier.
    const matched = rows.filter(row => externalReferenceMatches({ title: row.name, brand: row.brand ?? undefined, model: row.model ?? undefined }, identity));
    const selected = matched.filter(row => row.level === matched[0]?.level);
    const levels: Record<number, MatchLevel> = { 1: 'BRAND_MODEL', 2: 'BRAND_CATEGORY', 3: 'TITLE_CATEGORY', 4: 'CATEGORY_CONDITION' };
    return { listings: selected.map(row => ({ ...row, capturedAt: row.createdAt?.toISOString(), sourceKey: row.sellerId ? `mamihub:${row.sellerId}` : undefined })), matchLevel: selected[0] ? levels[selected[0].level] : null };
  }
}
