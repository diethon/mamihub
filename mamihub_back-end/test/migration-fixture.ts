import { readdir, readFile } from 'node:fs/promises';
import type { Client } from 'pg';
import { verifyTestDatabase } from './test-safety.mjs';

/** Replay actual historical SQL, including CHECK/RLS/partial indexes, in an owned test schema. */
export async function migrateFixtureSchema(client: Client, schema: string, beforeMigration?: (name: string) => Promise<void>): Promise<void> {
  await verifyTestDatabase();
  if (!/^(order|coupon)_test_[a-f0-9]{32}$/.test(schema)) throw new Error('Unsafe migration fixture schema');
  await client.query(`CREATE SCHEMA "${schema}"`);
  await client.query(`SET search_path TO "${schema}"`);
  const migrations = (await readdir('prisma/migrations', { withFileTypes: true })).filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  for (const migration of migrations) {
    await beforeMigration?.(migration);
    const sql = (await readFile(`prisma/migrations/${migration}/migration.sql`, 'utf8')).replace('CREATE SCHEMA IF NOT EXISTS "public";', '');
    if (/CREATE SCHEMA|"public"\.|SET\s+search_path/i.test(sql)) throw new Error('Migration fixture must not escape its isolated schema');
    await client.query(sql);
  }
}
