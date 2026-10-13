-- Identity checked before migrations, seed, fixtures and cleanup.
COMMENT ON DATABASE mamihub_test IS 'mamihub-disposable-test-v1';
-- Emulate Supabase Data API principals for local deny-by-default RLS tests.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
