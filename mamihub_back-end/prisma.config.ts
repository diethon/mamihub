import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  // Supabase transaction poolers are for app traffic, not schema migrations.
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL },
});
