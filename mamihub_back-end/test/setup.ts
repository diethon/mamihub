import './network-isolation.mjs';
import { assertTestEnvironment, verifyTestDatabase } from './test-safety.mjs';
assertTestEnvironment();
await verifyTestDatabase();
process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'mamihub-test-access-secret-32-characters-minimum';
process.env.JWT_REFRESH_SECRET = 'mamihub-test-refresh-secret-32-characters-minimum';
process.env.FRONTEND_URL = 'http://localhost:5173';
