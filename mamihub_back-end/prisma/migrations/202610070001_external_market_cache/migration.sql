CREATE TABLE "ExternalMarketCache" (
  "id" TEXT NOT NULL,
  "cacheKey" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "query" TEXT NOT NULL,
  "results" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ExternalMarketCache_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ExternalMarketCache_cacheKey_provider_key" ON "ExternalMarketCache"("cacheKey", "provider");
CREATE INDEX "ExternalMarketCache_expiresAt_idx" ON "ExternalMarketCache"("expiresAt");

-- Same backend-only access convention as the existing marketplace tables.
-- No public policies: Supabase anon/authenticated cannot inject market prices.
ALTER TABLE "ExternalMarketCache" ENABLE ROW LEVEL SECURITY;
