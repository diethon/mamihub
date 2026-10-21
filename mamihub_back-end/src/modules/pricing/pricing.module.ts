import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiPricingProvider, ExternalMarketProvider, MarketProvider } from './pricing.types.js';
import type { PricingAiContext } from './pricing.types.js';
import { pricingConfig } from './pricing.config.js';
import { OpenRouterPricingProvider } from './openrouter-pricing.provider.js';
import { PricingController } from './pricing.controller.js';
import { PricingSuggestionService } from './pricing-suggestion.service.js';
import { PricingBaselineService } from './pricing-baseline.service.js';
import { SimilarListingService } from './similar-listing.service.js';
import { MamihubMarketProvider, MarketReferenceService } from './market-reference.service.js';
import { HttpExternalMarketProvider } from './http-external-market.provider.js';
import { ExternalMarketCacheService } from './external-market-cache.service.js';
import { OpenRouterWebSearchMarketProvider } from './openrouter-web-search-market.provider.js';
import { resolveExternalMarketProvider } from './external-market-provider.resolver.js';
import { TavilyMarketProvider } from './tavily-market.provider.js';

class UnavailablePricingProvider extends AiPricingProvider {
  analyzePricing(_context: PricingAiContext): Promise<never> { return Promise.reject(new Error('Pricing provider unavailable')); }
}
@Module({
  controllers: [PricingController],
  providers: [SimilarListingService, MamihubMarketProvider, ExternalMarketCacheService, MarketReferenceService, PricingBaselineService, PricingSuggestionService,
    { provide: MarketProvider, useExisting: MamihubMarketProvider },
    HttpExternalMarketProvider, OpenRouterWebSearchMarketProvider, TavilyMarketProvider,
    { provide: ExternalMarketProvider, inject: [ConfigService, OpenRouterWebSearchMarketProvider, HttpExternalMarketProvider, TavilyMarketProvider], useFactory: resolveExternalMarketProvider },
    { provide: AiPricingProvider, inject: [ConfigService], useFactory: (config: ConfigService) =>
      pricingConfig(config).provider === 'openrouter' ? new OpenRouterPricingProvider(config) : new UnavailablePricingProvider() },
  ],
})
export class PricingModule {}
