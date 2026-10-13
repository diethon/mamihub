import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Client } from 'pg';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service.js';
import { ExternalMarketCacheService, externalMarketCacheKey } from './external-market-cache.service.js';
import type { MarketSearchQuery, ExternalPriceReference } from './pricing.types.js';
import { verifyTestDatabase } from '../../../test/test-safety.mjs';

// Opt-in: migration and real Prisma upserts in an isolated schema, never marketplace tables.
describe.skipIf(!process.env.PRICING_TEST_DATABASE_URL)('persistent external cache against PostgreSQL', () => {
  const schema = `pricing_cache_test_${randomUUID().replaceAll('-', '')}`;
  const query: MarketSearchQuery = { query: 'ikea antilop', title: 'Ghế ăn IKEA ANTILOP', category: 'chairs', brand: 'ikea', model: 'antilop' };
  const key = externalMarketCacheKey(query);
  const row: ExternalPriceReference = { title: 'Ghế ăn IKEA ANTILOP', price: 420000, currency: 'VND', source: 'test-api', capturedAt: '2026-10-07T00:00:00.000Z' };
  let sql: Client;
  let first: PrismaService;
  let second: PrismaService;
  let cache: ExternalMarketCacheService;
  let config: ConfigService;
  beforeAll(async () => {
    await verifyTestDatabase();
    if (!/^pricing_cache_test_[a-f0-9]{32}$/.test(schema)) throw new Error('Invalid test schema');
    const databaseUrl = process.env.PRICING_TEST_DATABASE_URL;
    if (!databaseUrl) throw new Error('Missing test database');
    sql = new Client({ connectionString: databaseUrl });
    await sql.connect();
    await sql.query(`CREATE SCHEMA "${schema}"`);
    await sql.query(`SET search_path TO "${schema}"`);
    await sql.query(await readFile('prisma/migrations/202610070001_external_market_cache/migration.sql', 'utf8'));
    const scopedUrl = new URL(databaseUrl);
    scopedUrl.searchParams.set('schema', schema);
    config = new ConfigService({ DATABASE_URL: scopedUrl.toString() });
    first = new PrismaService(config);
    cache = new ExternalMarketCacheService(first, config);
    await first.$connect();
  }, 60000);
  afterAll(async () => {
    await verifyTestDatabase();
    await first?.$disconnect();
    await second?.$disconnect();
    if (sql) {
      try { await sql.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`); }
      finally { await sql.end(); }
    }
  }, 60000);
  it('retains JSONB across independent clients and handles concurrent unique-key writes', async () => {
    const writes = await Promise.all(Array.from({ length: 4 }, () => cache.set(key, 'http_json', query, [row])));
    expect(writes).toEqual([true, true, true, true]);
    expect(await first.externalMarketCache.count({ where: { cacheKey: key, provider: 'http_json' } })).toBe(1);
    await first.$disconnect();
    second = new PrismaService(config);
    const afterRestart = new ExternalMarketCacheService(second, config);
    expect(await afterRestart.get(key, 'http_json', query)).toMatchObject({ hit: true, results: [row] });
    expect(await afterRestart.get(key, 'another-provider', query)).toMatchObject({ hit: false });
    await afterRestart.invalidate(key, 'http_json');
    expect(await afterRestart.get(key, 'http_json', query)).toMatchObject({ hit: false, expired: true });
    expect(await afterRestart.set(key, 'http_json', query, [row])).toBe(true);
    await second.externalMarketCache.update({ where: { cacheKey_provider: { cacheKey: key, provider: 'http_json' } }, data: { results: { invalid: true } } });
    expect(await afterRestart.get(key, 'http_json', query)).toMatchObject({ hit: false, invalid: true });
    expect(await afterRestart.set(key, 'http_json', query, [row])).toBe(true);
    expect(await afterRestart.get(key, 'http_json', query)).toMatchObject({ hit: true, results: [row] });
    const table = await sql.query<{ relrowsecurity: boolean }>(`SELECT relrowsecurity FROM pg_class WHERE oid = '"${schema}"."ExternalMarketCache"'::regclass`);
    expect(table.rows[0].relrowsecurity).toBe(true);
  }, 60000);
});
