import type { ProductCondition, UsageDuration } from '../../generated/prisma/enums.js';
import type { PriceAssessment, PriceRange, PricingConfidence, MarketReference } from './pricing.types.js';
import type { PricingSuggestionDto } from './pricing.dto.js';

// Initial heuristic, not an appraisal or a prediction of completed sales. Tune centrally.
export const PRICING_POLICY = {
  condition: { NEW: 1, LIKE_NEW: 0.8, GOOD: 0.65, USED: 0.45 } satisfies Record<ProductCondition, number>,
  usage: { UNUSED: 1, UNDER_3_MONTHS: 0.98, THREE_TO_SIX_MONTHS: 0.95, SIX_TO_TWELVE_MONTHS: 0.9, ONE_TO_TWO_YEARS: 0.8, OVER_TWO_YEARS: 0.65 } satisfies Record<UsageDuration, number>,
  defectFactor: 0.75, rounding: 1000,
  maxPrice: 1000000000, maxComparables: 200, titleOverlap: 0.5,
  outlierMinSamples: 6, outlierIqrMultiplier: 1.5,
  maxReasons: 4, maxReasonLength: 200,
  externalMaxResults: 50, externalMinimumTitleScore: 0.6,
  // Used + new searches, several classified listings per page.
  externalReferenceLimit: 16,
  externalOutlierMinSamples: 5,
  externalAccessoryTerms: ['phu kien', 'tray', 'cover', 'replacement', 'spare part', 'adapter', 'cushion', 'khay', 'dem lot', 'vo boc',
    'van may hut sua', 'van hut sua', 'van chan khong', 'van silicon', 'van silicone', 'pump valve', 'duckbill',
    'pheu may hut sua', 'pheu hut sua', 'pump flange', 'breast shield', 'ong hut sua', 'day ong', 'pump tubing',
    'num ty', 'num ti', 'bottle teat', 'bottle nipple', 'tui tru sua', 'binh tru sua', 'dong co may hut sua'],
  internalWeight: { one: 0.3, two: 0.45, several: 0.65, enough: 0.8 }, sparseInternalWeightCap: 0.5,
  confidenceRange: { LOW: 0.3, MEDIUM: 0.18, HIGH: 0.1 },
  assessmentTolerance: { LOW: 0.25, MEDIUM: 0.18, HIGH: 0.15 },
  // With fewer than two comparables only prices off by 2x or more (e.g. a missing/extra zero) are called high/low.
  confidence: { minTotal: 5, minInternal: 2, highTotal: 8, highInternal: 3, highScore: 78, mediumScore: 50, highSpread: 0.45, lowSpread: 0.9,
    minimumMatch: 0.6, highMatch: 0.85, highCondition: 0.85, highKnownCondition: 0.8, highRecent: 0.8, minimumSources: 2, highSources: 3,
    weights: { count: 25, internal: 15, match: 20, condition: 10, freshness: 10, spread: 10, sources: 5, original: 5 } },
  freshnessDays: 90, staleDays: 365, missingDateQuality: 0.5, unknownConditionQuality: 0.35, retailConditionQuality: 0.7, missingUsageQuality: 0.85,
  comboTerms: ['combo', 'bundle', 'set of', 'bo phu kien'],
  variantTerms: ['plus', 'pro', 'max', 'mini', 'ultra', 'natural', 'black', 'white', 'pink', 'blue', 'grey', 'gray', 'đen', 'trắng', 'hồng', 'xanh'],
  matchQuality: { BRAND_MODEL: 1, TITLE_CATEGORY: 0.75, BRAND_CATEGORY: 0.65, CATEGORY_CONDITION: 0.35 },
  olderDateQuality: 0.7, staleDateQuality: 0.3, minimumSourceQuality: 0.1, missingSourceQuality: 0.5,
} as const;

export function normalizePricingText(value: string | null | undefined): string {
  return (value ?? '').normalize('NFKC').toLocaleLowerCase('vi').trim().replace(/\s+/g, ' ');
}
export function productFactor(input: { condition: ProductCondition; usageDuration?: UsageDuration | null; hasDefects?: boolean | null }): number {
  return PRICING_POLICY.condition[input.condition] * (input.usageDuration ? PRICING_POLICY.usage[input.usageDuration] : 1) * (input.hasDefects ? PRICING_POLICY.defectFactor : 1);
}
export function assessPrice(price: number, range: PriceRange): PriceAssessment {
  return price < range.minPrice ? 'LOW' : price > range.maxPrice ? 'HIGH' : 'FAIR';
}
export function sellerPriceDifference(price: number, range: PriceRange): number { return Math.round((price - range.recommendedPrice) / range.recommendedPrice * 1000) / 10; }
export function assessSuggestedPrice(price: number, range: PriceRange, confidence: PricingConfidence, comparableCount = Infinity): PriceAssessment {
  // One source (possibly broken or mislabelled) is not enough to call a seller's price high or low.
  if (comparableCount < 2) return 'FAIR';
  const tolerance = PRICING_POLICY.assessmentTolerance[confidence];
  const difference = (price - range.recommendedPrice) / range.recommendedPrice;
  if (price >= range.minPrice && price <= range.maxPrice) return 'FAIR';
  return difference < -tolerance ? 'LOW' : difference > tolerance ? 'HIGH' : 'FAIR';
}
export function confidenceScore(input: PricingSuggestionDto, market: MarketReference): number {
  const internal = market.summary?.internal.statistics.similarListingCount ?? market.statistics.similarListingCount;
  const total = market.statistics.similarListingCount;
  const evidence = market.evidence;
  const spread = market.statistics.medianPrice ? Math.max(market.evidence?.sourceDisagreement ?? 0, ((market.percentiles?.p75 ?? market.statistics.maxPrice ?? 0) - (market.percentiles?.p25 ?? market.statistics.minPrice ?? 0)) / market.statistics.medianPrice) : Infinity;
  const weight = PRICING_POLICY.confidence.weights;
  return Math.round(Math.min(100, Math.min(total / 10, 1) * weight.count + Math.min(internal / 5, 1) * weight.internal +
    (evidence?.matchQuality ?? 0.4) * weight.match + (evidence?.conditionQuality ?? 0.5) * weight.condition +
    (evidence?.recentRatio ?? 0) * weight.freshness + Math.max(0, 1 - spread) * weight.spread +
    Math.min((evidence?.independentSources ?? 0) / 3, 1) * weight.sources + (input.originalPrice ? weight.original : 0)));
}
export function pricingConfidence(input: PricingSuggestionDto, market: MarketReference): PricingConfidence {
  const policy = PRICING_POLICY.confidence;
  const internal = market.summary?.internal.statistics.similarListingCount ?? market.statistics.similarListingCount;
  const total = market.statistics.similarListingCount;
  const evidence = market.evidence;
  const spread = market.statistics.medianPrice ? Math.max(market.evidence?.sourceDisagreement ?? 0, ((market.percentiles?.p75 ?? market.statistics.maxPrice ?? 0) - (market.percentiles?.p25 ?? market.statistics.minPrice ?? 0)) / market.statistics.medianPrice) : Infinity;
  const score = confidenceScore(input, market);
  if (total < policy.minTotal || spread > policy.lowSpread || (evidence?.matchQuality ?? 0.4) < policy.minimumMatch ||
      (input.condition !== 'NEW' && evidence && evidence.usedCount === 0) ||
      (evidence?.independentSources ?? 0) < policy.minimumSources) return 'LOW';
  if (total >= policy.highTotal && internal >= policy.highInternal && input.brand && input.model && input.usageDuration && input.hasDefects != null &&
      (evidence?.matchQuality ?? 0) >= policy.highMatch && (evidence?.conditionQuality ?? 0) >= policy.highCondition &&
      (evidence?.knownConditionRatio ?? 0) >= policy.highKnownCondition && (evidence?.recentRatio ?? 0) >= policy.highRecent &&
      (evidence?.independentSources ?? 0) >= policy.highSources && spread <= policy.highSpread && score >= policy.highScore) return 'HIGH';
  return score >= policy.mediumScore ? 'MEDIUM' : 'LOW';
}
