import { Client } from 'pg';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../database/prisma.service.js';
import { SimilarListingService } from './similar-listing.service.js';
import type { PricingSuggestionDto } from './pricing.dto.js';
import { verifyTestDatabase } from '../../../test/test-safety.mjs';

// Opt-in PostgreSQL test. Only temporary tables; never changes marketplace records or schema.
describe.skipIf(!process.env.PRICING_TEST_DATABASE_URL)('matching against PostgreSQL temporary fixtures', () => {
  let client: Client;
  let service: SimilarListingService;
  const input = { listingType: 'SALE', name: 'Ghế ăn Antilop', brand: 'IKEA', model: 'Antilop', categoryId: 'chairs', condition: 'GOOD', sellerPrice: 400000 } satisfies PricingSuggestionDto;
  beforeAll(async () => {
    await verifyTestDatabase();
    client = new Client({ connectionString: process.env.PRICING_TEST_DATABASE_URL });
    await client.connect();
    await client.query('BEGIN');
    await client.query(`CREATE TEMP TABLE "Category" (id text, hidden boolean); CREATE TEMP TABLE "User" (id text, "suspendedAt" timestamptz);
      CREATE TEMP TABLE "Listing" (id text, name text, brand text, model text, "categoryId" text, condition text, "usageDuration" text, "hasDefects" boolean, price integer, "createdAt" timestamptz, "sellerId" text, status text, "listingType" text, "deletedAt" timestamptz);
      INSERT INTO "Category" VALUES ('chairs', false), ('hidden', true), ('other', false);
      INSERT INTO "User" VALUES ('seller', null), ('suspended', now());`);
    const db = { $queryRaw: async (query: Prisma.Sql) => (await client.query(query.text, query.values)).rows };
    service = new SimilarListingService(db as unknown as PrismaService, new ConfigService({ DATABASE_URL: 'postgresql://fixture:fixture@localhost/fixture?schema=pg_temp' }));
  });
  afterAll(async () => { await verifyTestDatabase(); if (client) { await client.query('ROLLBACK'); await client.end(); } });
  beforeEach(async () => {
    await client.query('DELETE FROM "Listing"');
  });
  async function insert(id: string, values: { brand?: string | null; model?: string | null; name?: string; category?: string; condition?: string; status?: string; type?: string; price?: number; seller?: string; deleted?: boolean } = {}) {
    await client.query(`INSERT INTO "Listing" VALUES ($1, $2, $3, $4, $5, $6, null, false, $7, now(), $8, $9, $10, $11)`,
      [id, values.name ?? 'Ghế ăn Antilop', values.brand === undefined ? ' IKEA  ' : values.brand, values.model === undefined ? '  antilop ' : values.model,
        values.category ?? 'chairs', values.condition ?? 'GOOD', values.price ?? 420000, values.seller ?? 'seller', values.status ?? 'ACTIVE', values.type ?? 'SALE', values.deleted ? new Date() : null]);
  }
  it('prefers normalized exact brand/model over weaker category candidates', async () => {
    await insert('exact'); await insert('weaker', { model: 'different' });
    expect(await service.find(input)).toMatchObject({ matchLevel: 'BRAND_MODEL', listings: [expect.objectContaining({ model: '  antilop ' })] });
  });
  it('finds a name-only code despite optional prose and a different condition', async () => {
    await insert('code-only', { name: 'Xe ô tô điện trẻ em Mec XGD2023', brand: null, model: null, condition: 'GOOD' });
    await insert('wrong-code', { name: 'Xe ô tô điện trẻ em Mec XGD2024', brand: null, model: null, condition: 'NEW' });
    await insert('accessory', { name: 'Điều khiển xe ô tô điện XGD-2023', brand: null, model: null, condition: 'NEW' });
    const found = await service.find({ ...input, name: 'Xe Ô Tô Điện Trẻ Em XGD-2023 Kèm Điều Khiển Từ Xa', brand: null, model: null, condition: 'NEW' });
    expect(found.matchLevel).toBe('TITLE_CATEGORY');
    expect(found.listings.map(item => item.name)).toEqual(['Xe ô tô điện trẻ em Mec XGD2023']);
  });
  it('falls through valid metadata/title tiers but never substitutes an unrelated product in the same category', async () => {
    await insert('brand', { model: null });
    expect((await service.find(input)).matchLevel).toBe('BRAND_CATEGORY');
    expect((await service.find({ ...input, brand: null, model: null })).matchLevel).toBe('TITLE_CATEGORY');
    expect((await service.find({ ...input, brand: null, model: null, name: 'Xe đẩy trẻ em' })).listings).toEqual([]);
    expect((await service.find({ ...input, categoryId: 'other', brand: null, model: null })).listings).toHaveLength(0);
  });
  it('does not let an exact-metadata accessory hide a correct title-only listing', async () => {
    await insert('accessory', { name: 'Khay IKEA Antilop', price: 45000 });
    await insert('whole-product', { name: 'Ghế ăn IKEA Antilop', brand: null, model: null, price: 450000 });
    const result = await service.find(input);
    expect(result.matchLevel).toBe('TITLE_CATEGORY');
    expect(result.listings.map(item => item.price)).toEqual([450000]);
  });
  it('excludes giveaways, zero prices, rejected/hidden/draft/deleted and suspended sellers', async () => {
    await insert('valid');
    const invalid = [{ type: 'FREE_EXCHANGE' }, { price: 0 }, { status: 'REJECTED' }, { status: 'DRAFT' }, { status: 'PENDING' }, { status: 'HIDDEN' }, { status: 'SOLD' }, { deleted: true }, { seller: 'suspended' }, { category: 'hidden' }];
    for (const [index, value] of invalid.entries()) await insert(`invalid-${index}`, value);
    expect((await service.find(input)).listings).toHaveLength(1);
  });
  it('keeps title/category matching within category and treats user text as data', async () => {
    await insert('elsewhere', { category: 'other', brand: null, model: null });
    expect((await service.find({ ...input, brand: null, model: null })).listings).toHaveLength(0);
    expect((await service.find({ ...input, brand: "'; DROP TABLE Listing; --", model: null, categoryId: 'missing' })).listings).toHaveLength(0);
    expect((await client.query('SELECT count(*) FROM "Listing"')).rows[0].count).toBe('1');
  });
});
