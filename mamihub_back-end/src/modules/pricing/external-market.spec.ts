import { ConfigService } from '@nestjs/config';
import { MarketReferenceService, marketStatistics, combineMarketReferences } from './market-reference.service.js';
import { HttpExternalMarketProvider } from './http-external-market.provider.js';
import { buildMarketSearchQuery, normalizeExternalReferences } from './external-market.validation.js';
import { pricingConfidence } from './pricing.policy.js';
import { PricingBaselineService } from './pricing-baseline.service.js';
import { prepareMarketReference } from './market-evidence.js';
import { PricingSuggestionService } from './pricing-suggestion.service.js';
import { ExternalMarketCacheService } from './external-market-cache.service.js';
import type { PrismaService } from '../../database/prisma.service.js';
import type { ComparableListing, ExternalPriceReference, MarketReference, PricingAiContext } from './pricing.types.js';
import type { PricingSuggestionDto } from './pricing.dto.js';

const input = { listingType: 'SALE', name: 'Ghế ăn IKEA ANTILOP', categoryId: 'chairs', brand: 'IKEA', model: 'ANTILOP', condition: 'LIKE_NEW', usageDuration: 'THREE_TO_SIX_MONTHS', hasDefects: false, originalPrice: 690000, sellerPrice: 550000 } satisfies PricingSuggestionDto;
const query = buildMarketSearchQuery(input, 'Ghế ăn trẻ em');
const externalRow = (price = 435000): ExternalPriceReference => ({ title: 'Ghế ăn IKEA ANTILOP', price, currency: 'VND', source: 'Authorized commerce API', condition: 'LIKE_NEW', usageDuration: 'THREE_TO_SIX_MONTHS', hasDefects: false, capturedAt: '2026-01-01T00:00:00.000Z' });
const comparable = (price = 420000): ComparableListing => ({ name: input.name, brand: input.brand, model: input.model, categoryId: input.categoryId, condition: input.condition, usageDuration: input.usageDuration, hasDefects: false, price });
const internal = (count: number): MarketReference => ({ ...marketStatistics(Array.from({length: count}, () => comparable())), matchLevel: count ? 'BRAND_MODEL' : null });
function fixture(count: number, options: Record<string, unknown> = {}) {
  const own = { references: vi.fn().mockResolvedValue(internal(count)) };
  const outside = { findComparableProducts: vi.fn().mockResolvedValue([externalRow(430000), externalRow(435000), externalRow(440000)]) };
  const config = new ConfigService({ EXTERNAL_MARKET_ENABLED: true, EXTERNAL_MARKET_PROVIDER: 'http_json', EXTERNAL_MARKET_MAX_RESULTS: 50, ...options });
  const cache = { get: vi.fn().mockResolvedValue({ hit: false, expired: false, invalid: false, storageAvailable: true, results: [] }), set: vi.fn().mockResolvedValue(true) };
  return { own, outside, cache, service: new MarketReferenceService(own, outside, config, cache as unknown as ExternalMarketCacheService) };
}
describe('external normalization, matching and deduplication', () => {
  it('prioritizes title and identity without duplicated category or descriptions', () => {
    expect(query.query).toBe('ghế ăn ikea antilop');
    expect(buildMarketSearchQuery({ ...input, model: null }, 'Ghế ăn').query).toBe('ghế ăn ikea antilop');
    expect(buildMarketSearchQuery({ name: '  Ghế   Ăn ' }, 'Ghế ăn').query).toBe('ghế ăn');
  });
  it('removes repeated URLs/tracking variants and repeated title/price/source rows', () => {
    const rows = [externalRow(), { ...externalRow(), title: 'Ghế ăn IKEA Antilop', sourceUrl: 'https://commerce.example/item?utm_source=a&utm_campaign=x&fbclid=z' },
      { ...externalRow(), sourceUrl: 'https://commerce.example/item?utm_source=b#details' }, externalRow()];
    expect(normalizeExternalReferences(rows, query)).toHaveLength(2);
  });
  it.each([
    { price: 0 }, { price: -1 }, { price: '430.000đ' }, { price: 1.1 }, { currency: 'USD' }, { listingType: 'FREE_EXCHANGE' },
    { title: 'Cho tặng IKEA ANTILOP' }, { title: 'Ghế ăn Joie Mimzy' }, { model: 'wrong', title: 'Ghế ăn IKEA khác' },
    { sourceUrl: 'javascript:alert(1)' }, { sourceUrl: 'https://secret:secret@example.com/item' }, { capturedAt: 'bad date' },
    { condition: 'INVALID' }, { hasDefects: 'false' }, { source: '' },
  ])('rejects malformed, unrelated, non-VND and giveaway reference %j', invalid => {
    expect(normalizeExternalReferences([{ ...externalRow(), ...invalid }], query)).toEqual([]);
  });
  it('uses a minimum title matching score without brand/model and whitelists metadata', () => {
    const loose = buildMarketSearchQuery({ name: 'Ghế ăn Antilop' }, 'Ghế ăn');
    const rows = normalizeExternalReferences([{ ...externalRow(), email: 'private@example.com', images: ['private'] }, { ...externalRow(), title: 'Xe đẩy Joie' }], loose);
    expect(rows).toHaveLength(1);
    expect(rows[0]).not.toHaveProperty('email');
    expect(rows[0]).not.toHaveProperty('images');
  });
});
describe('internal-first external market orchestration', () => {
  afterEach(() => vi.useRealTimers());
  it('still searches outside when many internal rows have weak identity or only one independent seller', async () => {
    const f = fixture(6);
    f.own.references.mockResolvedValue(prepareMarketReference(input, Array.from({ length: 6 }, () => ({ ...comparable(), sourceKey: 'same-seller' })), 'TITLE_CATEGORY'));
    await f.service.references(input, 'Ghế ăn');
    expect(f.outside.findComparableProducts).toHaveBeenCalledOnce();
  });
  it('keeps external retail separate when Mamihub already has real used comparables', async () => {
    const f = fixture(2);
    f.own.references.mockResolvedValue(prepareMarketReference(input, [comparable(220000), comparable(240000)], 'BRAND_MODEL'));
    f.outside.findComparableProducts.mockResolvedValue([{ ...externalRow(690000), condition: 'NEW', usageDuration: 'UNUSED' }]);
    const result = await f.service.references(input, query.category);
    expect(result.statistics.medianPrice).toBe(230000);
    expect(result.summary?.external.statistics.similarListingCount).toBe(0);
    expect(result.summary?.external.retailMedian).toBe(690000);
    expect(result.summary?.external.references).toHaveLength(1);
  });
  it('does not call external when internal samples meet configurable threshold or feature is disabled', async () => {
    for (const f of [fixture(5), fixture(2, { AI_PRICING_MIN_INTERNAL_COMPARABLES: 2 }), fixture(0, { EXTERNAL_MARKET_ENABLED: false })]) {
      await f.service.references(input, 'Ghế ăn');
      expect(f.outside.findComparableProducts).not.toHaveBeenCalled();
    }
  });
  it('calls external below threshold without letting two sparse internal rows dominate', async () => {
    const f = fixture(2);
    f.outside.findComparableProducts.mockResolvedValue(Array.from({length: 8}, (_, index) => ({ ...externalRow(600000), sourceUrl: `https://commerce-${index}.example/item` })));
    const reference = await f.service.references(input, 'Ghế ăn');
    expect(f.outside.findComparableProducts).toHaveBeenCalledWith(expect.objectContaining({ query: 'ghế ăn ikea antilop' }));
    expect(reference.summary).toMatchObject({ internal: { statistics: { similarListingCount: 2 } }, external: { statistics: { similarListingCount: 8 } } });
    expect(reference.statistics.medianPrice).toBeGreaterThan(465000);
    expect(new PricingBaselineService().calculate(input, reference)?.recommendedPrice).toBe(Math.round(reference.statistics.medianPrice! / 1000) * 1000);
    expect(pricingConfidence(input, reference)).toBe('MEDIUM'); // Eight independent, matching sources improve evidence; sparse internal data still prevents HIGH.
  });
  it.each(['timeout', '429', '500', 'unavailable'])('preserves internal data on external %s', async reason => {
    const f = fixture(2); f.outside.findComparableProducts.mockRejectedValue(new Error(reason));
    const reference = await f.service.references(input, 'Ghế ăn');
    expect(reference.statistics.medianPrice).toBe(420000);
    expect(reference.summary?.external.statistics.similarListingCount).toBe(0);
    expect(pricingConfidence(input, reference)).toBe('LOW');
  });
  it('bounds adapter deadline even when it never resolves', async () => {
    vi.useFakeTimers();
    const f = fixture(2, { EXTERNAL_MARKET_TIMEOUT_MS: 100 });
    f.outside.findComparableProducts.mockImplementation(() => new Promise(() => {}));
    const pending = f.service.references(input, 'Ghế ăn');
    await vi.advanceTimersByTimeAsync(101);
    const result = await pending;
    expect(result.statistics.medianPrice).toBe(420000);
    expect(result).toMatchObject({ marketSearchAttempted: true, marketSearchSuccess: false, marketSearchFailureReason: 'TIMEOUT' });
    expect(f.cache.set).not.toHaveBeenCalled();
  });
  it('deduplicates and removes five-sample extreme outliers before counting', async () => {
    const f = fixture(0);
    f.outside.findComparableProducts.mockResolvedValue([400000, 420000, 430000, 450000, 8000000, 420000].map(price => externalRow(price)));
    const reference = await f.service.references(input, 'Ghế ăn');
    expect(reference.summary?.external.statistics).toMatchObject({ similarListingCount: 4, medianPrice: 425000, maxPrice: 450000 });
    expect(pricingConfidence(input, reference)).toBe('LOW'); // external-only never earns HIGH/MEDIUM.
  });
  it('excludes unknown condition from retail/used pricing and preserves original-price-only fallback', async () => {
    const f = fixture(0);
    f.outside.findComparableProducts.mockResolvedValue([{ ...externalRow(600000), condition: undefined, usageDuration: undefined }]);
    const reference = await f.service.references(input, 'Ghế ăn');
    expect(reference.summary?.external.statistics.similarListingCount).toBe(0);
    expect(reference.summary?.external.evidence?.unknownCount).toBe(1);
    expect(new PricingBaselineService().calculate(input, reference)?.recommendedPrice).toBe(524000);
    f.outside.findComparableProducts.mockRejectedValue(new Error('unavailable'));
    expect(new PricingBaselineService().calculate(input, await f.service.references(input))?.recommendedPrice).toBe(524000);
  });
  it('never searches external for free exchange and can recover from internal database failure', async () => {
    const f = fixture(0);
    await f.service.references({ ...input, listingType: 'FREE_EXCHANGE' } as unknown as PricingSuggestionDto);
    expect(f.outside.findComparableProducts).not.toHaveBeenCalled();
    f.own.references.mockRejectedValue(new Error('database unavailable'));
    expect((await f.service.references(input, 'Ghế ăn')).summary?.external.statistics.similarListingCount).toBe(3);
  });
  it('never gives HIGH confidence because of many external rows alone', () => {
    const outside = { ...marketStatistics(Array(30).fill(comparable(435000))), strongMatchCount: 30, references: [] };
    const own = internal(1);
    const combined = combineMarketReferences(own, outside);
    const reference = { ...combined, summary: { internal: own, external: outside, combined: combined.statistics } };
    expect(pricingConfidence(input, reference)).toBe('LOW');
    expect(pricingConfidence({ ...input, model: null }, reference)).toBe('LOW');
  });
  it('sends aggregates to pricing AI and exposes source counts without external URLs/entities', async () => {
    const f = fixture(2);
    const ai = { analyzePricing: vi.fn().mockResolvedValue({ recommendedPrice: 430000, minPrice: 390000, maxPrice: 460000, priceAssessment: 'FAIR', reasons: ['Tham khảo dữ liệu đã được kiểm tra.'] }) };
    const db = { category: { findFirst: vi.fn().mockResolvedValue({ name: 'Ghế ăn' }) } };
    const service = new PricingSuggestionService(db as unknown as PrismaService, f.service, new PricingBaselineService(), ai, new ConfigService());
    expect(await service.suggest(input)).toMatchObject({ source: 'BASELINE', marketSources: { internalCount: 2, externalCount: 3 }, confidence: 'LOW', priceAssessment: 'FAIR' }); // Free-form AI prices are rejected; asking price is inside the wider low-confidence interval.
    const context: PricingAiContext = ai.analyzePricing.mock.calls[0][0];
    expect(context.market).toMatchObject({ internalComparableCount: 2, externalComparableCount: 3, internalMedian: 420000, externalMedian: 435000 });
    expect(JSON.stringify(context)).not.toContain('sourceUrl');
    expect(context.market).not.toHaveProperty('references');
    f.own.references.mockResolvedValue(internal(0));
    expect(await service.suggest(input)).toMatchObject({ marketSources: { internalCount: 0, externalCount: 3 }, confidence: 'LOW' });
    const externalOnlyContext: PricingAiContext = ai.analyzePricing.mock.calls[1][0];
    expect(externalOnlyContext.market.internalMedian).toBeNull();
  });
});
describe('normalized HTTP external adapter (mock network)', () => {
  const config = new ConfigService({ EXTERNAL_MARKET_ENABLED: true, EXTERNAL_MARKET_PROVIDER: 'http_json', EXTERNAL_MARKET_BASE_URL: 'https://authorized.example/v1', EXTERNAL_MARKET_API_KEY: 'test-only' });
  afterEach(() => vi.unstubAllGlobals());
  it('sends only search fields, parses the contract and never calls OpenRouter', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [externalRow()] })));
    vi.stubGlobal('fetch', fetcher);
    expect(await new HttpExternalMarketProvider(config).findComparableProducts(query)).toHaveLength(1);
    expect(fetcher).toHaveBeenCalledWith('https://authorized.example/v1/search', expect.objectContaining({ redirect: 'error', signal: expect.any(AbortSignal) }));
    const body: unknown = JSON.parse(fetcher.mock.calls[0][1].body as string);
    expect(body).toMatchObject({ query: 'ghế ăn ikea antilop', currency: 'VND' });
    expect(body).not.toHaveProperty('sellerPrice');
    expect(body).not.toHaveProperty('defectDescription');
  });
  it.each([429, 500, 503])('rejects HTTP %s so orchestration can fall back', async status => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('upstream', {status})));
    await expect(new HttpExternalMarketProvider(config).findComparableProducts(query)).rejects.toThrow(`HTTP ${status}`);
  });
  it('handles malformed JSON/envelopes and disabled/unconfigured providers', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('{bad json'));
    vi.stubGlobal('fetch', fetcher);
    await expect(new HttpExternalMarketProvider(config).findComparableProducts(query)).rejects.toThrow();
    fetcher.mockResolvedValue(new Response('{}'));
    await expect(new HttpExternalMarketProvider(config).findComparableProducts(query)).rejects.toThrow('Invalid external');
    fetcher.mockClear();
    expect(await new HttpExternalMarketProvider(new ConfigService()).findComparableProducts(query)).toEqual([]);
    expect(fetcher).not.toHaveBeenCalled();
  });
});
