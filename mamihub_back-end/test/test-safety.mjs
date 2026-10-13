import { Client } from 'pg';

export const databaseKeys = ['DATABASE_URL', 'DIRECT_URL', 'ORDER_TEST_DATABASE_URL', 'PRICING_TEST_DATABASE_URL'];
const identity = 'mamihub-disposable-test-v1';

/** No fallback to dotenv, a hosted DB, an arbitrary port or a caller-provided schema. */
export function assertTestEnvironment(env = process.env) {
  if (env.MAMIHUB_TEST_DATABASE !== identity || !['test', 'development'].includes(env.NODE_ENV)) {
    throw new Error('Test database refused: explicit sandbox intent is required');
  }
  let canonical;
  for (const key of databaseKeys) {
    let url;
    try { url = new URL(env[key]); } catch { throw new Error(`Test database refused: ${key} missing or invalid`); }
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || url.hostname !== '127.0.0.1' || url.port !== '55432' ||
        url.pathname !== '/mamihub_test' || url.username !== 'mamihub_test' || !url.password || url.search || url.hash) {
      throw new Error(`Test database refused: ${key} must target the dedicated local sandbox`);
    }
    const normalized = `${url.hostname}:${url.port}${url.pathname}:${url.username}:${url.password}`;
    if (canonical && normalized !== canonical) throw new Error('Test database refused: database targets disagree');
    canonical = normalized;
  }
  return env.DATABASE_URL;
}

export async function verifyTestDatabase(env = process.env) {
  const client = new Client({ connectionString: assertTestEnvironment(env), connectionTimeoutMillis: 5000 });
  try {
    await client.connect();
    const { rows } = await client.query(`SELECT current_database() AS db, current_user AS usr,
      shobj_description(oid, 'pg_database') AS marker FROM pg_database WHERE datname=current_database()`);
    if (rows[0]?.db !== 'mamihub_test' || rows[0]?.usr !== 'mamihub_test' || rows[0]?.marker !== identity) {
      throw new Error('Test database refused: server identity marker mismatch');
    }
  } catch {
    // Never surface driver errors containing supplied credentials/connection strings.
    throw new Error('Test database refused: identity check failed; no mutation authorized');
  } finally { await client.end(); }
}
