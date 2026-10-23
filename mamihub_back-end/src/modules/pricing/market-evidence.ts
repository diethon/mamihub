import type { PricingSuggestionDto } from './pricing.dto.js';
import type { ComparableListing, ExternalPriceReference, ExternalReferenceSummary, MarketEvidence, MarketReference, MatchLevel, WeightedComparable } from './pricing.types.js';
import { PRICING_POLICY, productFactor } from './pricing.policy.js';
import { median, retainMarketPrices, marketStatistics } from './market-statistics.js';

export function retainReferencePrices(references: ExternalPriceReference[]): ExternalPriceReference[] {
  // Cache only seller-independent raw references; never run IQR across raw new/used prices.
  const groups = new Map<string, ExternalPriceReference[]>();
  for (const item of references) { const key = item.condition ?? 'UNKNOWN'; groups.set(key, [...(groups.get(key) ?? []), item]); }
  const accepted = new Set([...groups.values()].flatMap(items => retainMarketPrices(items, PRICING_POLICY.externalOutlierMinSamples)));
  return references.filter(item => accepted.has(item));
}
export function adjustedComparablePrice(input: PricingSuggestionDto, item: ComparableListing): number {
  const policy = PRICING_POLICY;
  if (item.condition === 'UNKNOWN') return item.price;
  if (item.condition === 'NEW') return Math.round(item.price * productFactor(input));
  const condition = policy.condition[input.condition] / policy.condition[item.condition];
  const usage = input.usageDuration && item.usageDuration ? policy.usage[input.usageDuration] / policy.usage[item.usageDuration] : 1;
  const defect = (input.hasDefects ? policy.defectFactor : 1) / (item.hasDefects ? policy.defectFactor : 1);
  return Math.round(item.price * condition * usage * defect);
}
export function weightedPercentile(items: Array<{ price: number; weight: number }>, fraction: number): number {
  const sorted = [...items].sort((a, b) => a.price - b.price);
  const total = sorted.reduce((sum, item) => sum + item.weight, 0);
  if (!sorted.length || total <= 0) return 0;
  let running = 0;
  for (const [index, item] of sorted.entries()) {
    running += item.weight;
    if (Math.abs(running - total * fraction) < 1e-9 && sorted[index + 1]) return (item.price + sorted[index + 1].price) / 2;
    if (running >= total * fraction) return item.price;
  }
  return sorted[sorted.length - 1].price;
}
function evidence(samples: WeightedComparable[], total = samples.length): MarketEvidence {
  const denominator = Math.max(total, 1);
  const sum = (field: 'quality' | 'matchQuality' | 'conditionQuality') => samples.reduce((value, item) => value + item[field], 0) / denominator;
  return { matchQuality: sum('matchQuality'), conditionQuality: sum('conditionQuality'), averageQuality: sum('quality'),
    knownConditionRatio: samples.filter(item => item.knownCondition).length / denominator, recentRatio: samples.filter(item => item.recent).length / denominator,
    independentSources: new Set(samples.flatMap(item => item.sourceKey ? [item.sourceKey] : [])).size,
    newCount: samples.filter(item => item.kind === 'NEW').length, usedCount: samples.filter(item => item.kind === 'USED').length, unknownCount: samples.filter(item => item.kind === 'UNKNOWN').length };
}
export function prepareMarketReference(input: PricingSuggestionDto, listings: ComparableListing[], matchLevel: MatchLevel | null): MarketReference {
  const allSamples = listings.map(item => {
    const kind = item.condition === 'NEW' ? 'NEW' : item.condition === 'UNKNOWN' ? 'UNKNOWN' : 'USED';
    const age = item.capturedAt ? (Date.now() - Date.parse(item.capturedAt)) / 86400000 : Infinity;
    const recent = Number.isFinite(age) && age >= -1 && age <= PRICING_POLICY.freshnessDays;
    const freshness = recent ? 1 : age <= PRICING_POLICY.staleDays ? PRICING_POLICY.olderDateQuality : item.capturedAt ? PRICING_POLICY.staleDateQuality : PRICING_POLICY.missingDateQuality;
    const matchQuality = PRICING_POLICY.matchQuality[matchLevel ?? 'CATEGORY_CONDITION'] * Math.min(1, Math.max(0, item.matchingFactor ?? 1));
    const conditionQuality = kind === 'UNKNOWN' ? PRICING_POLICY.unknownConditionQuality : kind === 'NEW' && input.condition !== 'NEW' ? PRICING_POLICY.retailConditionQuality :
      Math.min(PRICING_POLICY.condition[input.condition], PRICING_POLICY.condition[item.condition === 'UNKNOWN' ? 'NEW' : item.condition]) / Math.max(PRICING_POLICY.condition[input.condition], PRICING_POLICY.condition[item.condition === 'UNKNOWN' ? 'NEW' : item.condition]);
    const usageQuality = item.usageDuration || kind === 'NEW' ? 1 : PRICING_POLICY.missingUsageQuality;
    return { price: adjustedComparablePrice(input, item), quality: matchQuality * conditionQuality * usageQuality * freshness, matchQuality, conditionQuality,
      knownCondition: kind !== 'UNKNOWN', recent, sourceKey: item.sourceKey, kind } satisfies WeightedComparable;
  });
  // Keep retail and used statistics independent. Retail estimates cannot shift a real used market.
  const used = allSamples.filter(item => item.kind === 'USED');
  const fresh = allSamples.filter(item => item.kind === 'NEW');
  const selected = input.condition === 'NEW' && fresh.length ? fresh : used.length ? used : input.usageDuration ? fresh : [];
  const samples = retainMarketPrices(selected, PRICING_POLICY.externalOutlierMinSamples);
  const weights = samples.map(item => ({ price: item.price, weight: item.quality }));
  const prices = samples.map(item => item.price);
  const stats = { similarListingCount: samples.length, minPrice: prices.length ? Math.min(...prices) : null, maxPrice: prices.length ? Math.max(...prices) : null,
    medianPrice: prices.length ? Math.round(weightedPercentile(weights, 0.5)) : null,
    averagePrice: prices.length ? Math.round(weights.reduce((sum, item) => sum + item.price * item.weight, 0) / weights.reduce((sum, item) => sum + item.weight, 0)) : null };
  const retail = listings.filter(item => item.condition === 'NEW').map(item => item.price);
  const conditionStatistics = {
    NEW: marketStatistics(listings.filter(item => item.condition === 'NEW')).statistics,
    USED: marketStatistics(listings.filter(item => item.condition !== 'NEW' && item.condition !== 'UNKNOWN')).statistics,
    UNKNOWN: marketStatistics(listings.filter(item => item.condition === 'UNKNOWN')).statistics,
  };
  const selectedEvidence = { ...evidence(samples), newCount: conditionStatistics.NEW.similarListingCount,
    usedCount: conditionStatistics.USED.similarListingCount, unknownCount: conditionStatistics.UNKNOWN.similarListingCount };
  return { statistics: stats, matchLevel, samples, evidence: selectedEvidence, conditionStatistics, targetAdjusted: true, typicalFactor: productFactor(input),
    percentiles: { p25: weightedPercentile(weights, 0.25), p75: weightedPercentile(weights, 0.75) }, retailMedian: retail.length ? median(retail) : null };
}
export function adjustAggregateReference(input: PricingSuggestionDto, market: MarketReference): MarketReference {
  if (market.targetAdjusted) return market;
  const factor = productFactor(input) / market.typicalFactor;
  const price = (value: number | null) => value == null ? null : Math.round(value * factor);
  return { ...market, targetAdjusted: true, typicalFactor: productFactor(input), statistics: { ...market.statistics, minPrice: price(market.statistics.minPrice), maxPrice: price(market.statistics.maxPrice), medianPrice: price(market.statistics.medianPrice), averagePrice: price(market.statistics.averagePrice) } };
}
export function internalMarketWeight(internal: MarketReference, external: ExternalReferenceSummary): number {
  const count = internal.statistics.similarListingCount;
  const base = count >= 5 ? PRICING_POLICY.internalWeight.enough : count >= 3 ? PRICING_POLICY.internalWeight.several : count === 2 ? PRICING_POLICY.internalWeight.two : PRICING_POLICY.internalWeight.one;
  const own = Math.max(PRICING_POLICY.minimumSourceQuality, internal.evidence?.averageQuality ?? PRICING_POLICY.missingSourceQuality);
  const outside = Math.max(PRICING_POLICY.minimumSourceQuality, external.evidence?.averageQuality ?? PRICING_POLICY.missingSourceQuality);
  const result = base * own / (base * own + (1 - base) * outside);
  return count < 3 ? Math.min(PRICING_POLICY.sparseInternalWeightCap, result) : result;
}
export function combinePreparedMarkets(internal: MarketReference, external: ExternalReferenceSummary): MarketReference {
  if (!external.statistics.medianPrice) return { ...internal };
  if (!internal.statistics.medianPrice) return { ...external, matchLevel: null };
  const ownWeight = internalMarketWeight(internal, external);
  const sampleWeights = (samples: WeightedComparable[], mass: number) => {
    const denominator = samples.reduce((sum, item) => sum + item.quality, 0);
    return samples.map(item => ({ price: item.price, weight: denominator ? mass * item.quality / denominator : 0 }));
  };
  const samples = [...(internal.samples ?? []), ...(external.samples ?? [])];
  const weights = [...sampleWeights(internal.samples ?? [], ownWeight), ...sampleWeights(external.samples ?? [], 1 - ownWeight)];
  const total = internal.statistics.similarListingCount + external.statistics.similarListingCount;
  const blend = (inside: number, outside: number) => Math.round(inside * ownWeight + outside * (1 - ownWeight));
  const complete = samples.length === total;
  const center = complete ? Math.round(weightedPercentile(weights, 0.5)) : blend(internal.statistics.medianPrice, external.statistics.medianPrice);
  const stats = { similarListingCount: total, minPrice: Math.min(internal.statistics.minPrice ?? center, external.statistics.minPrice ?? center), maxPrice: Math.max(internal.statistics.maxPrice ?? center, external.statistics.maxPrice ?? center),
    medianPrice: center, averagePrice: complete ? Math.round(weights.reduce((sum, item) => sum + item.price * item.weight, 0)) : blend(internal.statistics.averagePrice ?? center, external.statistics.averagePrice ?? center) };
  return { statistics: stats, samples, evidence: { ...evidence(samples, total), sourceDisagreement: Math.abs(internal.statistics.medianPrice - external.statistics.medianPrice) / Math.max(center, 1) }, matchLevel: internal.matchLevel,
    targetAdjusted: internal.targetAdjusted && external.targetAdjusted, typicalFactor: internal.typicalFactor,
    ...(complete ? { percentiles: { p25: weightedPercentile(weights, 0.25), p75: weightedPercentile(weights, 0.75) } } : {}) };
}
