import './network-isolation.mjs';
import { databaseKeys, assertTestEnvironment, verifyTestDatabase } from './test-safety.mjs';

// Direct unit runs stay DB-free. Supplying ANY integration URL requires all guards.
if (process.env.MAMIHUB_TEST_DATABASE || process.env.ORDER_TEST_DATABASE_URL || process.env.PRICING_TEST_DATABASE_URL) {
  assertTestEnvironment();
  await verifyTestDatabase();
} else {
  if (databaseKeys.some(key => process.env[key])) throw new Error('Use the sandbox runner; inherited database configuration is refused');
  process.env.NODE_ENV = 'test';
}
