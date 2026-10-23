import { PRICING_POLICY, productFactor } from './pricing.policy.js';
import type { ComparableListing } from './pricing.types.js';

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length === 0 ? 0 : sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
export function retainMarketPrices<T extends { price: number }>(listings: T[], minimumSamples: number = PRICING_POLICY.outlierMinSamples): T[] {
  let retained = listings.filter(item => Number.isSafeInteger(item.price) && item.price > 0 && item.price <= PRICING_POLICY.maxPrice);
  if (retained.length >= minimumSamples) {
    const sorted = retained.map(item => item.price).sort((a, b) => a - b);
    const q = (fraction: number) => { const position = (sorted.length - 1) * fraction; const lower = Math.floor(position); return sorted[lower] + (sorted[Math.ceil(position)] - sorted[lower]) * (position - lower); };
    const q1 = q(0.25); const q3 = q(0.75);
    const fence = (q3 - q1) * PRICING_POLICY.outlierIqrMultiplier;
    retained = retained.filter(item => item.price >= q1 - fence && item.price <= q3 + fence);
  }
  return retained;
}
export function marketStatistics(listings: ComparableListing[], minimumSamples: number = PRICING_POLICY.outlierMinSamples) {
  const retained = retainMarketPrices(listings, minimumSamples);
  const prices = retained.map(item => item.price);
  return { statistics: {
    similarListingCount: prices.length, minPrice: prices.length ? Math.min(...prices) : null, maxPrice: prices.length ? Math.max(...prices) : null,
    medianPrice: prices.length ? median(prices) : null, averagePrice: prices.length ? Math.round(prices.reduce((sum, value) => sum + value, 0) / prices.length) : null,
  }, typicalFactor: retained.length ? median(retained.map(item => productFactor({ ...item, condition: item.condition === 'UNKNOWN' ? 'NEW' : item.condition }))) : 1 };
}
