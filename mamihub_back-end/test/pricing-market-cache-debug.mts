import { loadEnvFile } from 'node:process';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

// Manual, product-scoped inspection. Never search, delete rows or invalidate other products.
loadEnvFile('.env');
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is required.');
const prefix = 'v3|brand-model|chilux|peace natural|';
const provider = 'openrouter_web_search';
const keyFlag = process.argv.indexOf('--cache-key');
const cacheKey = keyFlag >= 0 ? process.argv[keyFlag + 1] : undefined;
if (
  keyFlag >= 0 &&
  (!cacheKey?.startsWith(prefix) || cacheKey.split('|').length !== 5)
)
  throw new Error(
    'Only an exact Chilux Peace Natural cache key without extra variants is supported.',
  );
const db = new PrismaClient({
  adapter: new PrismaPg(
    {
      connectionString,
      connectionTimeoutMillis: 5000,
      statement_timeout: 5000,
    },
    {
      schema: new URL(connectionString).searchParams.get('schema') ?? 'public',
    },
  ),
});
try {
  const rows = await db.externalMarketCache.findMany({
    where: { provider, cacheKey: cacheKey ?? { startsWith: prefix } },
    select: { cacheKey: true, expiresAt: true, results: true },
    take: 20,
  });
  console.log(
    JSON.stringify({
      mode: 'product-scoped-cache-inspection',
      paidSearches: 0,
      rows: rows.map((row) => ({
        cacheKey: row.cacheKey,
        expiresAt: row.expiresAt.toISOString(),
        resultCount: Array.isArray(row.results) ? row.results.length : null,
        expired: row.expiresAt.getTime() <= Date.now(),
      })),
    }),
  );
  if (process.argv.includes('--invalidate-empty')) {
    const eligible = rows.filter(
      (row) =>
        row.cacheKey.split('|').length === 5 &&
        Array.isArray(row.results) &&
        row.results.length === 0 &&
        row.expiresAt.getTime() > Date.now(),
    );
    if (eligible.length !== 1 || (!cacheKey && rows.length !== 1)) {
      console.log(
        JSON.stringify({
          invalidated: 0,
          reason:
            rows.length === 0
              ? 'NO_MATCHING_CACHE'
              : 'NO_UNIQUE_ACTIVE_NEGATIVE_CACHE',
          hint: 'Use --cache-key for an exact key when multiple categories exist.',
        }),
      );
    } else {
      const row = eligible[0];
      // Conditional update avoids expiring newly refreshed positive references during a concurrent write.
      const result = await db.externalMarketCache.updateMany({
        where: {
          cacheKey: row.cacheKey,
          provider,
          expiresAt: row.expiresAt,
          results: { equals: [] },
        },
        data: { expiresAt: new Date(0) },
      });
      console.log(
        JSON.stringify({
          invalidated: result.count,
          cacheKey: row.cacheKey,
          provider,
          rowsDeleted: 0,
        }),
      );
    }
  }
} catch {
  console.error(
    'Product-scoped cache inspection failed; database details are suppressed.',
  );
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
