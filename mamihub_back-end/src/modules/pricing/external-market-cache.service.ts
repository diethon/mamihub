import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { ExternalPriceReference, MarketSearchQuery, MatchedMarketProduct } from './pricing.types.js';
import { normalizeMatchedProducts } from './matched-market-products.js';
import { normalizePricingText, PRICING_POLICY } from './pricing.policy.js';
import { declaredModelNumbers, marketWheelVariant, modelCodes, normalizeExternalReferences } from './external-market.validation.js';
import { externalMarketConfig } from './external-market.config.js';
import { clothingSizes, specificationKey } from './product-specifications.js';

function keyPart(value: string | null): string {
  return normalizePricingText(value).normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
export function externalMarketCacheKey(query: MarketSearchQuery, category = query.category): string {
  const brand = keyPart(query.brand);
  const model = keyPart(query.model);
  const title = keyPart(query.title);
  const scope = keyPart(category);
  const variants = PRICING_POLICY.variantTerms.map(keyPart).filter(term => ` ${title} `.includes(` ${term} `) && !` ${model} `.includes(` ${term} `));
  const specs = specificationKey(query.title);
  const modelNumbers = declaredModelNumbers(query.title, query.model).map(code => `code:${code}`);
  const titleCodes = modelCodes(query.title).filter(code => !modelCodes(query.model ?? '').includes(code)).map(code => `sku:${code}`);
  const wheelVariant = marketWheelVariant(query.title);
  const variantKey = [...variants, ...specs, ...clothingSizes(query.title).map(size => `size:${size}`), ...modelNumbers, ...titleCodes,
    ...(wheelVariant ? [`wheels:${wheelVariant.toLowerCase()}`] : [])].sort().join(',');
  // Previously cached empty name-only searches must not hide newly supported code matches.
  const codeIdentity = !brand && model && modelCodes(query.model ?? '').length === 1 ? '|identity:code-title-v1' : '';
  return brand && model ? `v3|brand-model|${brand}|${model}|${scope}${variantKey ? `|${variantKey}` : ''}` : brand ? `v3|brand-title|${brand}|${title}|${scope}` : `v3|title|${title}|${scope}${codeIdentity}`;
}
export interface ExternalCacheLookup {
  hit: boolean; negative: boolean; expired: boolean; invalid: boolean; storageAvailable: boolean; results: ExternalPriceReference[];
  matchedProducts?: MatchedMarketProduct[];
}
export function marketCacheTtlMinutes(settings: ReturnType<typeof externalMarketConfig>, references: ExternalPriceReference[]): number {
  // Missing/unknown prices and missing condition are weak evidence, not a six-hour price cache.
  if (!references.some(item => item.condition && item.condition !== 'UNKNOWN')) return Math.min(5, settings.negativeCacheTtlMinutes);
  return references.length === 1 ? settings.singleCacheTtlMinutes : settings.cacheTtlMinutes;
}
const cacheFields = new Set(['title', 'price', 'currency', 'source', 'sourceUrl', 'capturedAt', 'condition', 'usageDuration', 'hasDefects', 'originalPrice', 'brand', 'model', 'category']);
export function readCachedExternalReferences(value: unknown, query: MarketSearchQuery): ExternalPriceReference[] | null {
  if (!Array.isArray(value)) return null;
  // Stored data must already be normalized: missing timestamps, unknown fields,
  // invalid/duplicate/unrelated rows invalidate the whole entry rather than silently serving a partial cache.
  for (const item of value) {
    if (!item || typeof item !== 'object' || Array.isArray(item) || !('capturedAt' in item) || typeof item.capturedAt !== 'string' ||
        Object.keys(item).some(key => !cacheFields.has(key))) return null;
    const raw: Record<string, unknown> = item;
    if (['brand', 'model', 'sourceUrl', 'condition', 'usageDuration', 'category'].some(key => key in raw && typeof raw[key] !== 'string') ||
        ('hasDefects' in raw && typeof raw.hasDefects !== 'boolean') ||
        ('originalPrice' in raw && (typeof raw.originalPrice !== 'number' || !Number.isSafeInteger(raw.originalPrice) || raw.originalPrice <= 0 || raw.originalPrice > PRICING_POLICY.maxPrice))) return null;
  }
  const references = normalizeExternalReferences(value, query);
  return references.length === value.length ? references : null;
}
function jsonReference(item: ExternalPriceReference): Prisma.InputJsonObject {
  return {
    title: item.title, price: item.price, currency: item.currency, source: item.source, capturedAt: item.capturedAt,
    ...(item.sourceUrl !== undefined ? { sourceUrl: item.sourceUrl } : {}),
    ...(item.condition !== undefined ? { condition: item.condition } : {}),
    ...(item.usageDuration !== undefined ? { usageDuration: item.usageDuration } : {}),
    ...(item.hasDefects !== undefined ? { hasDefects: item.hasDefects } : {}),
    ...(item.originalPrice !== undefined ? { originalPrice: item.originalPrice } : {}),
    ...(item.brand !== undefined ? { brand: item.brand } : {}), ...(item.model !== undefined ? { model: item.model } : {}),
    ...(item.category !== undefined ? { category: item.category } : {}),
  };
}

@Injectable()
export class ExternalMarketCacheService {
  constructor(private readonly db: PrismaService, private readonly config: ConfigService) {}
  async get(cacheKey: string, provider: string, query: MarketSearchQuery): Promise<ExternalCacheLookup> {
    const miss: ExternalCacheLookup = { hit: false, negative: false, expired: false, invalid: false, storageAvailable: true, results: [] };
    try {
      const record = await this.db.externalMarketCache.findUnique({ where: { cacheKey_provider: { cacheKey, provider } }, select: { results: true, expiresAt: true, updatedAt: true } });
      if (!record) return miss;
      const expiry = record.expiresAt.getTime();
      if (!Number.isFinite(expiry)) return { ...miss, invalid: true };
      if (expiry <= Date.now()) return { ...miss, expired: true };
      const envelope = record.results && typeof record.results === 'object' && !Array.isArray(record.results) ? record.results : null;
      if (envelope && (envelope.version !== 1 || !Array.isArray(envelope.matchedProducts) || Object.keys(envelope).some(key => !['version', 'references', 'matchedProducts'].includes(key)))) return { ...miss, invalid: true };
      const references = readCachedExternalReferences(envelope ? envelope.references : record.results, query);
      const matchedProducts = envelope ? normalizeMatchedProducts(envelope.matchedProducts, query) : [];
      if (references === null || (envelope && Array.isArray(envelope.matchedProducts) && matchedProducts.length !== envelope.matchedProducts.length)) return { ...miss, invalid: true };
      // Apply the shorter weak-evidence lifetime to records written before this policy too.
      if (record.updatedAt instanceof Date && record.updatedAt.getTime() + marketCacheTtlMinutes(externalMarketConfig(this.config), references) * 60000 <= Date.now()) return { ...miss, expired: true };
      return { ...miss, hit: true, negative: references.length === 0 && matchedProducts.length === 0, results: references, ...(envelope ? { matchedProducts } : {}) };
    } catch { return { ...miss, storageAvailable: false }; }
  }
  async set(cacheKey: string, provider: string, query: MarketSearchQuery, results: ExternalPriceReference[], products: MatchedMarketProduct[] = []): Promise<boolean> {
    // Whitelist even typed input; never serialize an upstream object/entity, prompt or final AI price.
    const references = normalizeExternalReferences(results, query);
    if (references.length !== results.length) return false;
    const matchedProducts = normalizeMatchedProducts(products, query);
    if (matchedProducts.length !== products.length) return false;
    const settings = externalMarketConfig(this.config);
    const ttl = marketCacheTtlMinutes(settings, references);
    const jsonReferences = references.map(jsonReference);
    const data = {
      query: query.query, results: matchedProducts.length ? { version: 1, references: jsonReferences,
        matchedProducts: matchedProducts.map(item => ({ title: item.title, price: item.price, condition: item.condition, sourceUrl: item.sourceUrl })) } : jsonReferences,
      // Provider failures never reach this write path. Cache normalized sources only.
      expiresAt: new Date(Date.now() + ttl * 60000),
    };
    const where = { cacheKey_provider: { cacheKey, provider } };
    try {
      await this.db.externalMarketCache.upsert({ where, create: { cacheKey, provider, ...data }, update: data });
      return true;
    } catch (error) {
      // Native database upsert normally resolves concurrent misses. If an ORM path
      // races on the unique key, update the row created by the winning request once.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        try { await this.db.externalMarketCache.update({ where, data }); return true; } catch { return false; }
      }
      return false;
    }
  }
  async invalidate(cacheKey: string, provider: string): Promise<boolean> {
    try {
      await this.db.externalMarketCache.updateMany({ where: { cacheKey, provider }, data: { expiresAt: new Date(0) } });
      return true;
    } catch { return false; }
  }
}
