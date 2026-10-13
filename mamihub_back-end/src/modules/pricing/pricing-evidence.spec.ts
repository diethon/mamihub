import { ConfigService } from '@nestjs/config';
import type { PrismaService } from '../../database/prisma.service.js';
import type { PricingSuggestionDto } from './pricing.dto.js';
import type { ComparableListing, ExternalReferenceSummary, MarketReference, PricingAiContext } from './pricing.types.js';
import { adjustedComparablePrice, combinePreparedMarkets, internalMarketWeight, prepareMarketReference, retainReferencePrices } from './market-evidence.js';
import { PricingBaselineService } from './pricing-baseline.service.js';
import { PricingSuggestionService } from './pricing-suggestion.service.js';
import type { MarketReferenceService } from './market-reference.service.js';
import { assessSuggestedPrice, pricingConfidence, productFactor } from './pricing.policy.js';
import { buildMarketSearchQuery, normalizeExternalReferences } from './external-market.validation.js';
import { extractVndSearchPrice } from './openrouter-web-search.validation.js';

const input = { listingType: 'SALE', name: 'Máy hút sữa Spectra S1', categoryId: 'pumps', brand: 'Spectra', model: 'S1', condition: 'GOOD', usageDuration: 'THREE_TO_SIX_MONTHS', originalPrice: 6900000, sellerPrice: 4500000, hasDefects: false } satisfies PricingSuggestionDto;
const row = (index: number, price = 2300000): ComparableListing => ({ name: input.name, brand: input.brand, model: input.model, categoryId: input.categoryId,
  condition: input.condition, usageDuration: input.usageDuration, hasDefects: false, price, capturedAt: new Date().toISOString(), sourceKey: `independent:${index}` });
function reference(own: number, outside: number): MarketReference {
  const internal = prepareMarketReference(input, Array.from({ length: own }, (_, i) => row(i, 2200000)), 'BRAND_MODEL');
  const external: ExternalReferenceSummary = { ...prepareMarketReference(input, Array.from({ length: outside }, (_, i) => row(i + own, 2400000)), 'BRAND_MODEL'), references: [], strongMatchCount: outside };
  const combined = combinePreparedMarkets(internal, external);
  return { ...combined, summary: { internal, external, combined: combined.statistics } };
}
const baseline = new PricingBaselineService();
function service(market: MarketReference, mode: 'valid' | 'english' | 'invented' = 'valid') {
  const ai = { analyzePricing: vi.fn(async (context: PricingAiContext) => ({ ...context.baseline,
    ...(mode === 'invented' ? { recommendedPrice: context.baseline.recommendedPrice + 1000 } : {}),
    priceAssessment: 'HIGH' as const, reasonCodes: ['SOURCE_COUNTS' as const],
    reasons: [mode === 'english' ? 'Significantly overpriced. Seller price exceeds market value.' : context.explanation!.candidates.find(item => item.code === 'SOURCE_COUNTS')!.text] })) };
  const db = { category: { findFirst: vi.fn().mockResolvedValue({ name: 'Máy hút sữa' }) } };
  return new PricingSuggestionService(db as unknown as PrismaService, { references: vi.fn().mockResolvedValue(market) } as unknown as MarketReferenceService, baseline, ai, new ConfigService());
}

describe('evidence-driven pricing and Vietnamese output', () => {
  it.each([[0, 3, 'LOW'], [1, 3, 'LOW'], [3, 3, 'MEDIUM'], [5, 5, 'HIGH']] as const)('%s Mamihub + %s market => %s', async (own, outside, confidence) => {
    const market = reference(own, outside);
    const result = await service(market).suggest(input);
    expect(result).toMatchObject({ status: 'AVAILABLE', confidence, marketSources: { internalCount: own, externalCount: outside } });
    expect(result).toMatchObject({ recommendedPrice: baseline.calculate(input, market)!.recommendedPrice });
    if (result.status !== 'AVAILABLE') throw new Error('Expected available result');
    expect(result.minPrice).toBeLessThan(result.recommendedPrice);
    expect(result.maxPrice).toBeGreaterThan(result.recommendedPrice);
    if (confidence === 'LOW') {
      expect(result.warnings).toEqual(['Dữ liệu hiện tại còn hạn chế, vì vậy mức giá đề xuất chỉ mang tính tham khảo.']);
      expect(result.summary).not.toMatch(/cao đáng kể|quá đắt|định giá sai|cao hơn rất nhiều/i);
      expect((result.maxPrice - result.minPrice) / result.recommendedPrice).toBeGreaterThanOrEqual(0.59);
    }
    expect([...result.reasons, result.summary!, ...(result.warnings ?? [])].join(' ')).not.toMatch(/seller|market median|overpriced|low confidence|confirm/i);
  });
  it('uses external-only market at full weight instead of weighting empty internal data', () => {
    expect(reference(0, 3).statistics.medianPrice).toBe(2400000);
  });
  it('increases internal weight with sample size and caps a single internal reference', () => {
    const weight = (count: number) => { const market = reference(count, 5); return internalMarketWeight(market.summary!.internal, market.summary!.external); };
    expect(weight(1)).toBeLessThanOrEqual(0.5);
    expect(weight(1)).toBeLessThan(weight(3));
    expect(weight(3)).toBeLessThan(weight(5));
    expect(reference(1, 3).statistics.medianPrice).toBe(2400000);
  });
  it('returns identical deterministic prices for valid, English and price-changing model replies', async () => {
    const market = reference(1, 3);
    const normal = await service(market).suggest(input);
    for (const mode of ['english', 'invented'] as const) {
      const result = await service(market, mode).suggest(input);
      expect(result).toMatchObject({ source: 'BASELINE', recommendedPrice: normal.status === 'AVAILABLE' ? normal.recommendedPrice : 0 });
      expect(JSON.stringify(result)).not.toMatch(/overpriced|Seller price/);
    }
  });
  it('keeps adjusted retail data separate from raw used prices and does not discount twice', () => {
    const fresh = { ...row(1, 6900000), condition: 'NEW' as const, usageDuration: 'UNUSED' as const };
    expect(adjustedComparablePrice(input, fresh)).toBe(Math.round(6900000 * productFactor(input)));
    expect(adjustedComparablePrice(input, row(0))).toBe(2300000);
    const market = prepareMarketReference(input, [fresh], 'BRAND_MODEL');
    expect(market.retailMedian).toBe(6900000);
    expect(market.statistics.medianPrice).toBe(adjustedComparablePrice(input, fresh));
    expect(baseline.calculate(input, market)!.recommendedPrice).toBe(Math.round(market.statistics.medianPrice! / 1000) * 1000);
  });
  it('does not classify a legitimate retail price as an outlier among raw used prices', () => {
    const refs = [2200000, 2250000, 2300000, 2350000].map(price => ({ title: input.name, price, currency: 'VND' as const, source: 'store', capturedAt: new Date().toISOString(), condition: 'GOOD' as const }));
    expect(retainReferencePrices([...refs, { ...refs[0], condition: 'NEW', price: 6900000 }])).toHaveLength(5);
  });
  it('does not earn high confidence from mostly different-condition retail references', () => {
    const internal = prepareMarketReference(input, [row(0), row(1), row(2)], 'BRAND_MODEL');
    const external: ExternalReferenceSummary = { ...prepareMarketReference(input, Array.from({ length: 5 }, (_, i) => ({ ...row(i + 3, 3500000), condition: 'NEW' as const })), 'BRAND_MODEL'), references: [], strongMatchCount: 5 };
    const combined = combinePreparedMarkets(internal, external);
    const market = { ...combined, summary: { internal, external, combined: combined.statistics } };
    expect(pricingConfidence(input, market)).not.toBe('HIGH');
  });
  it('removes extreme outliers after target-condition adjustment', () => {
    const market = prepareMarketReference(input, [2200000, 2250000, 2300000, 2350000, 2400000, 80000000].map((price, i) => row(i, price)), 'BRAND_MODEL');
    expect(market.statistics.similarListingCount).toBe(5);
    expect(market.statistics.maxPrice).toBe(2400000);
  });
  it('widens the low-confidence range compared with high-confidence evidence', () => {
    const low = baseline.calculate(input, reference(1, 3))!;
    const high = baseline.calculate(input, reference(5, 5))!;
    expect((low.maxPrice - low.minPrice) / low.recommendedPrice).toBeGreaterThan((high.maxPrice - high.minPrice) / high.recommendedPrice);
  });
  it.each(['stale', 'same source', 'unknown condition', 'weak model', 'dispersed'] as const)('does not claim high confidence with %s', kind => {
    const rows = Array.from({ length: 10 }, (_, i) => ({ ...row(i), ...(kind === 'stale' ? { capturedAt: '2020-01-01T00:00:00Z' } : {}),
      ...(kind === 'same source' ? { sourceKey: 'same' } : {}), ...(kind === 'unknown condition' ? { condition: 'UNKNOWN' as const } : {}) }));
    const market = prepareMarketReference(input, rows, kind === 'weak model' ? 'CATEGORY_CONDITION' : 'BRAND_MODEL');
    if (kind === 'dispersed') market.evidence!.sourceDisagreement = 2;
    expect(pricingConfidence(input, market)).not.toBe('HIGH');
  });
  it.each(['LOW', 'FAIR', 'HIGH'] as const)('assesses %s using range and percentage difference', async assessment => {
    const market = reference(5, 5); const range = baseline.calculate(input, market)!;
    const sellerPrice = assessment === 'LOW' ? Math.round(range.minPrice * 0.5) : assessment === 'HIGH' ? range.maxPrice * 2 : range.recommendedPrice;
    expect(assessSuggestedPrice(sellerPrice, range, 'HIGH')).toBe(assessment);
    expect(await service(market).suggest({ ...input, sellerPrice })).toMatchObject({ priceAssessment: assessment });
  });
  it.each(['Spectra S2', 'Spectra S10', 'Spectra S1 hoặc S2', 'Spectra S1 Plus', 'Adapter Spectra S1', 'Phụ kiện Spectra S1', 'Combo Spectra S1', 'Máy hút sữa Spectra S1 160ml'])('rejects mismatched/accessory/bundle reference %s', title => {
    const query = buildMarketSearchQuery({ ...input, name: `${input.name} 120 ml` }, 'Máy hút sữa');
    expect(normalizeExternalReferences([{ title, price: 2000000, currency: 'VND', source: 'store' }], query)).toEqual([]);
  });
  it.each(['Trả góp 150.000đ mỗi tháng', 'Đặt cọc 150.000đ', 'Giá từ 150.000đ - sản phẩm chính 699.000đ', 'Phí vận chuyển 30.000đ'])('rejects non-product/ambiguous price %s', snippet => {
    expect(extractVndSearchPrice(snippet)).toEqual({ rejection: 'AMBIGUOUS_PRICE' });
  });
});
