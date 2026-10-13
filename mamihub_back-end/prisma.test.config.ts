import { defineConfig } from 'prisma/config';
import { assertTestEnvironment, verifyTestDatabase } from './test/test-safety.mjs';

assertTestEnvironment();
await verifyTestDatabase();
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  datasource: { url: process.env.DIRECT_URL },
});
