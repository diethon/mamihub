import { isIP } from 'node:net';
import type { MarketSearchQuery, MatchedMarketProduct, ReferenceCondition } from './pricing.types.js';
import { externalReferenceMatches, publicProductText } from './external-market.validation.js';
import { safeMarketSourceUrl } from './market-search-diagnostics.js';
import { PRICING_POLICY } from './pricing.policy.js';

const isCondition = (value: unknown): value is ReferenceCondition =>
  typeof value === 'string' && ['NEW', 'LIKE_NEW', 'GOOD', 'USED', 'UNKNOWN'].includes(value);

/** Public identity evidence, distinct from price comparables. Never infer a missing price. */
export function normalizeMatchedProducts(items: unknown, query: MarketSearchQuery): MatchedMarketProduct[] {
  if (!Array.isArray(items)) return [];
  const matches: MatchedMarketProduct[] = [];
  const seen = new Set<string>();
  for (const value of items.slice(0, PRICING_POLICY.externalMaxResults)) {
    if (!value || typeof value !== 'object') continue;
    const item: Record<string, unknown> = value;
    if (typeof item.title !== 'string' || item.title.length < 3 || item.title.length > 200 || typeof item.sourceUrl !== 'string' ||
        !isCondition(item.condition) || (item.price !== null && (typeof item.price !== 'number' || !Number.isSafeInteger(item.price) || item.price <= 0 || item.price > PRICING_POLICY.maxPrice))) continue;
    if (!externalReferenceMatches({ title: item.title }, query)) continue;
    const sourceUrl = safeMarketSourceUrl(item.sourceUrl);
    if (!sourceUrl) continue;
    const url = new URL(sourceUrl);
    if (url.protocol !== 'https:' || isIP(url.hostname.replace(/^\[|\]$/gu, '')) || !url.hostname.includes('.') || /\.(?:local|localhost|internal)$/u.test(url.hostname) || seen.has(sourceUrl)) continue;
    seen.add(sourceUrl);
    matches.push({ title: publicProductText(item.title), price: item.price, sourceUrl, condition: item.condition });
  }
  return matches;
}
