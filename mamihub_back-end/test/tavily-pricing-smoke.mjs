// npm run build, then node test/tavily-pricing-smoke.mjs
// Read-only marketplace lookup; cache is in-memory and no listings/orders are written.
import 'dotenv/config';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../dist/database/prisma.service.js';
import { SimilarListingService } from '../dist/modules/pricing/similar-listing.service.js';
import { MamihubMarketProvider, MarketReferenceService } from '../dist/modules/pricing/market-reference.service.js';
import { TavilyMarketProvider } from '../dist/modules/pricing/tavily-market.provider.js';
import { OpenRouterPricingProvider } from '../dist/modules/pricing/openrouter-pricing.provider.js';
import { PricingBaselineService } from '../dist/modules/pricing/pricing-baseline.service.js';
import { PricingSuggestionService } from '../dist/modules/pricing/pricing-suggestion.service.js';

if (!process.env.TAVILY_API_KEY?.trim()) {
  console.error('Missing TAVILY_API_KEY in backend .env. Add a free-plan key locally; never paste it into chat.');
  process.exit(2);
}
Logger.overrideLogger(false);
// Test direct search + actual pricing orchestration, without a paid AI explanation call.
const config = new ConfigService({ ...process.env, EXTERNAL_MARKET_ENABLED: true, EXTERNAL_MARKET_PROVIDER: 'tavily', AI_PRICING_ENABLED: false });
const db = new PrismaService(config);
const cache = { get: async () => ({ hit: false, negative: false, expired: false, invalid: false, storageAvailable: true, results: [] }), set: async () => true };
try {
  const market = new MarketReferenceService(new MamihubMarketProvider(new SimilarListingService(db, config)), new TavilyMarketProvider(config), config, cache);
  const service = new PricingSuggestionService(db, market, new PricingBaselineService(), new OpenRouterPricingProvider(config), config);
  const duplicateCode = process.argv.includes('--duplicate-code');
  const products = duplicateCode ? [
    { name: 'Xe Ô Tô Điện Trẻ Em XGD-2023 Kèm Điều Khiển Từ Xa', brand: 'XGD-2023', model: 'XGD-2023', categoryId: 'category-do-choi', condition: 'GOOD', originalPrice: 1200000, usageDuration: 'THREE_TO_SIX_MONTHS', sellerPrice: 3000000 },
  ] : process.argv.includes('--name-only') ? [
    { name: 'Xe Ô Tô Điện Trẻ Em XGD-2023 Kèm Điều Khiển Từ Xa', brand: null, model: null, categoryId: 'category-do-choi', condition: 'NEW', sellerPrice: 3000000 },
  ] : [
    { name: 'Nôi cũi Chilux Peace Natural', brand: 'Chilux', model: 'Peace Natural', categoryId: 'category-do-so-sinh' },
    { name: 'Máy hút sữa Spectra S1', brand: 'Spectra', model: 'S1', categoryId: 'category-do-dung-me' },
    { name: 'Ghế ăn IKEA Antilop', brand: 'IKEA', model: 'Antilop', categoryId: 'category-ghe-an' },
  ];
  for (const product of products) {
    if (!await db.category.findFirst({ where: { id: product.categoryId, hidden: false }, select: { id: true } })) {
      console.log(JSON.stringify({ name: product.name, skipped: 'Sample category not present in this database' })); continue;
    }
    const started = Date.now();
    const result = await service.suggest({ ...product, listingType: 'SALE', condition: product.condition ?? 'GOOD', usageDuration: product.usageDuration ?? 'SIX_TO_TWELVE_MONTHS', hasDefects: false, sellerPrice: product.sellerPrice ?? 1500000 });
    console.log(JSON.stringify({ name: product.name, ms: Date.now() - started, ...result }));
    if (!result.marketSearchAttempted || !result.marketSearchSuccess) process.exitCode = 1;
  }
} catch {
  console.error('Live search check failed. Check database connectivity and local provider configuration.'); process.exitCode = 1;
} finally { await db.$disconnect(); }
