import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { databaseKeys, assertTestEnvironment, verifyTestDatabase } from './test-safety.mjs';

const valid = () => ({ NODE_ENV: 'test', MAMIHUB_TEST_DATABASE: 'mamihub-disposable-test-v1', ...Object.fromEntries(databaseKeys.map(key => [key, 'postgresql://mamihub_test:fixture@127.0.0.1:55432/mamihub_test'])) });
await test('requires explicit intent and every database URL', () => {
  assert.throws(() => assertTestEnvironment({}));
  for (const key of databaseKeys) { const env = valid(); delete env[key]; assert.throws(() => assertTestEnvironment(env)); }
  assert.doesNotThrow(() => assertTestEnvironment(valid()));
});
await test('fails closed on hosted, alternate local, schema, user, port, db and mixed targets without leaking values', () => {
  const urls = ['postgresql://fixture:private@db.example.invalid:5432/app', 'postgresql://mamihub_test:private@localhost:55432/mamihub_test', 'postgresql://mamihub_test:private@127.0.0.1:5432/mamihub_test', 'postgresql://mamihub_test:private@127.0.0.1:55432/app', 'postgresql://postgres:private@127.0.0.1:55432/mamihub_test', 'postgresql://mamihub_test:private@127.0.0.1:55432/mamihub_test?schema=public'];
  for (const key of databaseKeys) for (const url of urls) {
    const env = { ...valid(), [key]: url };
    assert.throws(() => assertTestEnvironment(env), error => !error.message.includes('private') && !error.message.includes(url));
  }
  assert.throws(() => assertTestEnvironment({ ...valid(), NODE_ENV: 'production' }));
  assert.throws(() => assertTestEnvironment({ ...valid(), DIRECT_URL: 'postgresql://mamihub_test:different@127.0.0.1:55432/mamihub_test' }));
});
await test('rejects unsafe URL before attempting a connection', async () => {
  await assert.rejects(verifyTestDatabase({ ...valid(), DATABASE_URL: 'postgresql://fixture:private@db.example.invalid:5432/app' }), /refused/);
});
await test('a lookalike local database without identity marker cannot authorize mutations', async () => {
  // A separate disposable database is unnecessary: temporarily hide the marker,
  // verify through another connection, then restore in finally (sandbox only).
  const { Client } = await import('pg');
  const safe = { ...process.env };
  assertTestEnvironment(safe);
  await verifyTestDatabase(safe);
  const client = new Client({ connectionString: safe.DATABASE_URL });
  await client.connect();
  try {
    await client.query("COMMENT ON DATABASE mamihub_test IS 'wrong-test-identity'");
    await assert.rejects(verifyTestDatabase(safe), /identity check failed/);
  } finally {
    await client.query("COMMENT ON DATABASE mamihub_test IS 'mamihub-disposable-test-v1'");
    await client.end();
  }
  await verifyTestDatabase(safe);
});
await test('seed, test migration config, backend E2E and browser entrypoints reject a hosted target before fixtures', () => {
  const unsafe = { ...process.env, DATABASE_URL: 'postgresql://fixture:private@db.example.invalid:5432/app' };
  const commands = [
    ['node_modules/tsx/dist/cli.mjs', 'prisma/seed.ts'],
    ['node_modules/tsx/dist/cli.mjs', 'prisma.test.config.ts'],
    ['node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.config.e2e.ts'],
    ['test/browser-server.mjs'],
    ['../mamihub_front-end/scripts/test-api.mjs'],
  ];
  for (const args of commands) {
    const child = spawnSync(process.execPath, args, { env: { ...unsafe, NODE_ENV: args[1] === 'prisma/seed.ts' ? 'development' : 'test' }, encoding: 'utf8', timeout: 30000, windowsHide: true });
    assert.notEqual(child.status, 0, `Unsafe entrypoint unexpectedly succeeded: ${args.join(' ')}`);
    assert.match(child.stdout + child.stderr, /Test database refused/, `Entrypoint did not reach its isolation guard: ${args.join(' ')}`);
    assert.ok(!(child.stdout + child.stderr).includes('private@'), 'Credential appeared in a guard diagnostic');
  }
});
