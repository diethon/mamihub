import type { ConfigService } from '@nestjs/config';
import { ExternalMarketProvider } from './pricing.types.js';
import { externalMarketConfig } from './external-market.config.js';
import type { HttpExternalMarketProvider } from './http-external-market.provider.js';
import type { OpenRouterWebSearchMarketProvider } from './openrouter-web-search-market.provider.js';
import type { TavilyMarketProvider } from './tavily-market.provider.js';

class DisabledExternalMarketProvider extends ExternalMarketProvider {
  findComparableProducts(): Promise<[]> { return Promise.resolve([]); }
}
export function resolveExternalMarketProvider(config: ConfigService, web: OpenRouterWebSearchMarketProvider, http: HttpExternalMarketProvider, tavily?: TavilyMarketProvider): ExternalMarketProvider {
  const settings = externalMarketConfig(config);
  if (!settings.enabled) return new DisabledExternalMarketProvider();
  switch (settings.provider) {
    case 'openrouter_web_search': return web;
    case 'http_json': return http;
    case 'tavily': if (tavily) return tavily; throw new Error('Tavily provider is not registered');
    default: throw new Error('EXTERNAL_MARKET_PROVIDER must be openrouter_web_search, http_json or tavily');
  }
}
