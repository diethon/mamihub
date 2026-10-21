import type { ConfigService } from '@nestjs/config';
import { PRICING_POLICY } from './pricing.policy.js';

export const EXTERNAL_MARKET_PROVIDERS = ['openrouter_web_search', 'http_json', 'tavily'] as const;
export const MARKET_SEARCH_ENGINES = ['exa', 'parallel', 'perplexity', 'firecrawl'] as const;
export const EXTERNAL_MARKET_DEFAULTS = { enabled: false, provider: 'openrouter_web_search', timeoutMs: 15000, minInternalComparables: 5, cacheTtlMinutes: 1440, maxResults: 5 };
export function externalMarketConfig(config: ConfigService) {
  const enabled = config.get<string | boolean>('EXTERNAL_MARKET_ENABLED', false);
  const timeout = Number(config.get('MARKET_SEARCH_TIMEOUT_MS', config.get('EXTERNAL_MARKET_TIMEOUT_MS', EXTERNAL_MARKET_DEFAULTS.timeoutMs)));
  const engine = config.get<string>('MARKET_SEARCH_ENGINE', 'exa');
  const threshold = Number(config.get('AI_PRICING_MIN_INTERNAL_COMPARABLES', EXTERNAL_MARKET_DEFAULTS.minInternalComparables));
  const cacheTtl = Number(config.get('EXTERNAL_MARKET_CACHE_TTL_MINUTES', EXTERNAL_MARKET_DEFAULTS.cacheTtlMinutes));
  const maxResults = Number(config.get('EXTERNAL_MARKET_MAX_RESULTS', EXTERNAL_MARKET_DEFAULTS.maxResults));
  const debug = config.get<string | boolean>('MARKET_SEARCH_DEBUG', false);
  const verify = config.get<string | boolean>('MARKET_SOURCE_VERIFICATION_ENABLED', true);
  const ttl = (key: string, fallback: number) => {
    const value = Number(config.get(key, fallback));
    return Number.isInteger(value) && value >= 1 && value <= 525600 ? value : fallback;
  };
  return {
    enabled: enabled === true || enabled === 'true',
    provider: config.get<string>('EXTERNAL_MARKET_PROVIDER', EXTERNAL_MARKET_DEFAULTS.provider),
    baseUrl: config.get<string>('EXTERNAL_MARKET_BASE_URL', '').replace(/\/$/, ''),
    apiKey: config.get<string>('EXTERNAL_MARKET_API_KEY', ''),
    searchEngine: MARKET_SEARCH_ENGINES.find(value => value === engine) ?? 'exa',
    timeoutMs: Number.isInteger(timeout) && timeout >= 100 && timeout <= 20000 ? timeout : EXTERNAL_MARKET_DEFAULTS.timeoutMs,
    minInternalComparables: Number.isInteger(threshold) && threshold >= 1 && threshold <= 200 ? threshold : EXTERNAL_MARKET_DEFAULTS.minInternalComparables,
    cacheTtlMinutes: Number.isInteger(cacheTtl) && cacheTtl >= 1 && cacheTtl <= 525600 ? cacheTtl : EXTERNAL_MARKET_DEFAULTS.cacheTtlMinutes,
    singleCacheTtlMinutes: ttl('EXTERNAL_MARKET_SINGLE_CACHE_TTL_MINUTES', 360),
    negativeCacheTtlMinutes: ttl('EXTERNAL_MARKET_NEGATIVE_CACHE_TTL_MINUTES', 45),
    debugCandidates: config.get<string>('NODE_ENV') === 'development' && (debug === true || debug === 'true'),
    verifySources: verify === true || verify === 'true',
    maxResults: Number.isInteger(maxResults) && maxResults >= 1 && maxResults <= PRICING_POLICY.externalMaxResults ? Math.min(maxResults, config.get<string>('EXTERNAL_MARKET_PROVIDER', EXTERNAL_MARKET_DEFAULTS.provider) === 'http_json' ? PRICING_POLICY.externalMaxResults : 8) : EXTERNAL_MARKET_DEFAULTS.maxResults,
  };
}
