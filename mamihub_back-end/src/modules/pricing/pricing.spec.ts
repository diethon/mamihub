import { ConfigService } from '@nestjs/config';
import type { PrismaService } from '../../database/prisma.service.js';
import { PricingBaselineService } from './pricing-baseline.service.js';
import { PricingSuggestionService } from './pricing-suggestion.service.js';
import { MarketReferenceService, marketStatistics, median } from './market-reference.service.js';
import { assessPrice, normalizePricingText, pricingConfidence } from './pricing.policy.js';
import { OpenRouterPricingProvider } from './openrouter-pricing.provider.js';
import { validateAiPricing } from './pricing-ai.validation.js';
import type { ComparableListing, PricingAiContext } from './pricing.types.js';
import type { PricingSuggestionDto } from './pricing.dto.js';
import { prepareMarketReference } from './market-evidence.js';
import { pricingNarrative } from './pricing-explanation.js';
import { SimilarListingService } from './similar-listing.service.js';

const input = { listingType: 'SALE', name: 'Ghế ăn IKEA Antilop', categoryId: 'chairs', brand: 'IKEA', model: 'Antilop', condition: 'LIKE_NEW', usageDuration: 'THREE_TO_SIX_MONTHS', originalPrice: 690000, sellerPrice: 550000, hasDefects: false } satisfies PricingSuggestionDto;
const comparable = (price = 420000): ComparableListing => ({ name: input.name, brand: 'ikea', model: 'ANTILOP', categoryId: 'chairs', condition: 'LIKE_NEW', usageDuration: 'THREE_TO_SIX_MONTHS', hasDefects: false, price });
const market = prepareMarketReference(input, Array.from({ length: 18 }, (_, index) => ({ ...comparable(), capturedAt: new Date().toISOString(), sourceKey: 'seller:' + index })), 'BRAND_MODEL');
const oldRange = { recommendedPrice: 430000, minPrice: 390000, maxPrice: 460000 };
const baselineService = new PricingBaselineService();
const context: PricingAiContext = { product: { ...input, category: 'Ghế ăn' }, market: market.statistics, baseline: baselineService.calculate(input, market)!, explanation: { ...pricingNarrative(input, market, 'HIGH', 'HIGH', 31), confidence: 'HIGH' } };
const aiResult = { ...context.baseline, priceAssessment: 'HIGH' as const, reasonCodes: ['SOURCE_COUNTS' as const], reasons: [context.explanation!.candidates[0].text] };
const modelReply = { reasonCodes: ['SOURCE_COUNTS'] };

describe('pricing statistics and policy', () => {
  it('normalizes casing, full-width characters, whitespace and model text', () => {
    expect(normalizePricingText('  ＩＫＥＡ  Antilop\t ')).toBe('ikea antilop');
    expect(normalizePricingText(null)).toBe('');
  });
  it('calculates min, max, average and odd/even median without mutating prices', () => {
    const prices = [390000, 400000, 410000, 420000, 450000];
    expect(median(prices)).toBe(410000);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(marketStatistics(prices.map(price => comparable(price))).statistics).toEqual({ similarListingCount: 5, minPrice: 390000, maxPrice: 450000, medianPrice: 410000, averagePrice: 414000 });
    expect(prices[0]).toBe(390000);
  });
  it('rejects invalid/zero prices and removes extreme IQR outliers when sample is sufficient', () => {
    expect(marketStatistics([390000, 400000, 410000, 420000, 450000, 900000, 0, -1, NaN].map(price => comparable(price))).statistics)
      .toMatchObject({ similarListingCount: 5, medianPrice: 410000, maxPrice: 450000 });
    expect(marketStatistics([]).statistics.medianPrice).toBeNull();
  });
  it.each([[380000, 'LOW'], [420000, 'FAIR'], [460000, 'FAIR'], [550000, 'HIGH']] as const)('assesses %s as %s', (price, assessment) => {
    expect(assessPrice(price, oldRange)).toBe(assessment);
  });
  it('computes confidence from evidence, not the model', () => {
    expect(pricingConfidence(input, market)).toBe('HIGH');
    expect(pricingConfidence({ ...input, originalPrice: 0 }, market)).toBe('HIGH');
    expect(pricingConfidence(input, prepareMarketReference(input, Array.from({ length: 18 }, () => comparable()), 'CATEGORY_CONDITION'))).toBe('LOW');
    expect(pricingConfidence(input, { ...marketStatistics([comparable()]), matchLevel: 'BRAND_MODEL' })).toBe('LOW');
    expect(pricingConfidence(input, { ...market, evidence: { ...market.evidence!, sourceDisagreement: 1.2 } })).toBe('LOW');
  });
});
describe('deterministic baseline', () => {
  const noMarket = { ...marketStatistics([]), matchLevel: null };
  it('preserves a median for matching condition/usage rather than discounting twice', () => {
    expect(baselineService.calculate(input, market)?.recommendedPrice).toBe(420000);
  });
  it('uses original price without market and does not anchor to seller asking price', () => {
    const baseline = baselineService.calculate(input, noMarket);
    expect(baseline?.recommendedPrice).toBe(524000);
    expect(baselineService.calculate({ ...input, sellerPrice: 999999999 }, noMarket)).toEqual(baseline);
    expect(baselineService.calculate({ ...input, originalPrice: 0 }, noMarket)).toBeNull();
  });
  it('discounts condition, longer use and defects with a centralized policy', () => {
    const standard = baselineService.calculate(input, noMarket)!.recommendedPrice;
    expect(baselineService.calculate({ ...input, condition: 'USED' }, noMarket)!.recommendedPrice).toBeLessThan(standard);
    expect(baselineService.calculate({ ...input, usageDuration: 'OVER_TWO_YEARS' }, noMarket)!.recommendedPrice).toBeLessThan(standard);
    expect(baselineService.calculate({ ...input, hasDefects: true }, noMarket)!.recommendedPrice).toBeLessThan(standard);
  });
  it('caps the original-price fallback and handles tiny positive prices', () => {
    const value = baselineService.calculate({ ...input, originalPrice: 50 }, noMarket)!;
    expect(value.maxPrice).toBeLessThanOrEqual(50);
    expect(value.minPrice).toBeGreaterThan(0);
    expect(value.minPrice).toBeLessThanOrEqual(value.recommendedPrice);
  });
});
describe('AI server validation', () => {
  it('accepts sane JSON and rejects invented, inverted, fractional and oversized output', () => {
    expect(validateAiPricing(aiResult, context)).toBe(true);
    for (const value of [null, { ...aiResult, recommendedPrice: -5000000 }, { ...aiResult, recommendedPrice: 100000000 },
      { ...aiResult, minPrice: 500000 }, { ...aiResult, maxPrice: 800000 }, { ...aiResult, recommendedPrice: 430000.5 },
      { ...aiResult, reasons: Array(5).fill('reason') }, { ...aiResult, reasons: ['x'.repeat(201)] }, { ...aiResult, priceAssessment: 'UNKNOWN' }]) {
      expect(validateAiPricing(value, context)).toBe(false);
    }
  });
});
function suggestionFixture(settings: Record<string, unknown> = {}) {
  const db = { category: { findFirst: vi.fn().mockResolvedValue({ name: 'Ghế ăn' }) } };
  const references = vi.fn().mockResolvedValue(market);
  const ai = { analyzePricing: vi.fn().mockResolvedValue(aiResult) };
  const service = new PricingSuggestionService(db as unknown as PrismaService, { references } as unknown as MarketReferenceService, baselineService, ai, new ConfigService(settings));
  return { service, ai, references, db };
}
describe('pricing suggestion orchestration', () => {
  afterEach(() => vi.useRealTimers());
  it('uses valid AI but overrides its assessment and whitelists context', async () => {
    const { service, ai } = suggestionFixture();
    const result = await service.suggest({ ...input, userId: 'private-user', address: 'private-address' } as PricingSuggestionDto);
    expect(result).toMatchObject({ source: 'AI', confidence: 'HIGH', priceAssessment: 'HIGH', similarListingCount: 18 });
    const sent = ai.analyzePricing.mock.calls[0]?.[0];
    expect(JSON.stringify(sent)).not.toContain('private-');
    expect(sent).not.toHaveProperty('images');
  });
  it.each(['invalid', '429', '401', '503', 'malformed'])('falls back on %s AI response', async reason => {
    const { service, ai } = suggestionFixture();
    if (reason === 'invalid') ai.analyzePricing.mockResolvedValue({ ...aiResult, recommendedPrice: 999999999 });
    else ai.analyzePricing.mockRejectedValue(new Error(reason));
    expect(await service.suggest(input)).toMatchObject({ source: 'BASELINE', recommendedPrice: 420000, priceAssessment: 'HIGH' });
  });
  it('enforces deadline even when an adapter never resolves', async () => {
    vi.useFakeTimers();
    const { service, ai } = suggestionFixture({ AI_PRICING_TIMEOUT_MS: 100 });
    ai.analyzePricing.mockImplementation(() => new Promise(() => {}));
    const pending = service.suggest(input);
    await vi.advanceTimersByTimeAsync(101);
    expect(await pending).toMatchObject({ source: 'BASELINE' });
  });
  it('disables AI without disabling baseline', async () => {
    const { service, ai } = suggestionFixture({ AI_PRICING_ENABLED: false });
    expect(await service.suggest(input)).toMatchObject({ source: 'BASELINE' });
    expect(ai.analyzePricing).not.toHaveBeenCalled();
  });
  it('returns insufficient data without inventing prices or calling AI', async () => {
    const { service, ai, references } = suggestionFixture();
    references.mockResolvedValue({ ...marketStatistics([]), matchLevel: null });
    expect(await service.suggest({ ...input, originalPrice: 0 })).toMatchObject({ status: 'INSUFFICIENT_DATA' });
    expect(ai.analyzePricing).not.toHaveBeenCalled();
  });
  it('handles database failure, rejects hidden categories and giveaways', async () => {
    const { service, references, db } = suggestionFixture();
    references.mockRejectedValue(new Error('database unavailable'));
    expect(await service.suggest(input)).toMatchObject({ status: 'AVAILABLE', confidence: 'LOW' });
    db.category.findFirst.mockRejectedValueOnce(new Error('connection unavailable'));
    expect(await service.suggest(input)).toMatchObject({ status: 'INSUFFICIENT_DATA' });
    db.category.findFirst.mockResolvedValueOnce(null);
    await expect(service.suggest(input)).rejects.toThrow('Danh mục không hợp lệ');
    await expect(service.suggest({ ...input, listingType: 'FREE_EXCHANGE' } as unknown as PricingSuggestionDto)).rejects.toThrow('Chỉ hỗ trợ gợi ý giá');
  });
});
describe('OpenRouter adapter (mock HTTP only)', () => {
  const config = new ConfigService({ OPENROUTER_API_KEY: 'test-only', OPENROUTER_MODEL: 'configured/model', OPENROUTER_BASE_URL: 'https://ai.example/v1' });
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  it('sends configurable model, small JSON context and low temperature', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(modelReply) } }] })));
    vi.stubGlobal('fetch', fetcher);
    expect(await new OpenRouterPricingProvider(config).analyzePricing(context)).toEqual(aiResult);
    expect(fetcher).toHaveBeenCalledWith('https://ai.example/v1/chat/completions', expect.objectContaining({ signal: expect.any(AbortSignal) }));
    const body = JSON.parse(fetcher.mock.calls[0][1].body as string) as { model: string; temperature: number; max_tokens: number; response_format: object };
    expect(body).toMatchObject({ model: 'configured/model', temperature: 0.2, max_tokens: 500, reasoning: { enabled: false }, response_format: { type: 'json_object' } });
  });
  it('reports exhausted output budget separately instead of attempting to parse empty content', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ choices: [{ finish_reason: 'length', message: { content: null, reasoning: 'unreturned thinking' } }] }))));
    await expect(new OpenRouterPricingProvider(config).analyzePricing(context)).rejects.toMatchObject({ failureReason: 'TRUNCATED_RESPONSE' });
  });
  it('permits explicitly enabled low reasoning without changing model/business context', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(modelReply) } }] })));
    vi.stubGlobal('fetch', fetcher);
    await new OpenRouterPricingProvider(new ConfigService({ OPENROUTER_API_KEY: 'test-only', OPENROUTER_REASONING_ENABLED: 'true' })).analyzePricing(context);
    expect(JSON.parse(fetcher.mock.calls[0][1].body as string)).toMatchObject({ reasoning: { enabled: true, effort: 'low' } });
  });
  it.each([401, 429, 400, 404, 500, 503])('rejects HTTP %s for baseline fallback', async status => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('upstream error', { status })));
    await expect(new OpenRouterPricingProvider(config).analyzePricing(context)).rejects.toThrow(`HTTP ${status}`);
  });
  it.each([{}, { choices: [] }, { choices: [{ message: { content: 'not json' } }] }, { choices: [{ message: { content: '{}' } }] }])('rejects malformed envelope/content', async envelope => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(envelope))));
    await expect(new OpenRouterPricingProvider(config).analyzePricing(context)).rejects.toThrow();
  });
  it('propagates timeout and never calls HTTP without a key', async () => {
    const fetcher = vi.fn().mockRejectedValue(new DOMException('Timed out', 'TimeoutError'));
    vi.stubGlobal('fetch', fetcher);
    await expect(new OpenRouterPricingProvider(config).analyzePricing(context)).rejects.toThrow('Timed out');
    fetcher.mockClear();
    await expect(new OpenRouterPricingProvider(new ConfigService()).analyzePricing(context)).rejects.toThrow('unavailable');
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('supports standard JSON parsing for text-only models without regex', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(modelReply) } }] })));
    vi.stubGlobal('fetch', fetcher);
    await new OpenRouterPricingProvider(new ConfigService({ OPENROUTER_API_KEY: 'test-only', OPENROUTER_RESPONSE_FORMAT: 'json_text' })).analyzePricing(context);
    expect(JSON.parse(fetcher.mock.calls[0][1].body as string)).not.toHaveProperty('response_format');
  });
});
describe('similar listing database query', () => {
  it('parameterizes product text and excludes non-public, free, deleted and invalid priced listings before matching', async () => {
    const query = vi.fn().mockResolvedValue([{ ...comparable(), level: 1 }]);
    const service = new SimilarListingService({ $queryRaw: query } as unknown as PrismaService, new ConfigService({ DATABASE_URL: 'postgresql://test:test@localhost/test' }));
    expect(await service.find(input)).toMatchObject({ matchLevel: 'BRAND_MODEL', listings: [expect.objectContaining({ price: 420000 })] });
    const sql = query.mock.calls[0][0] as { text: string; values: unknown[] };
    expect(sql.text).toContain('l."listingType" = \'SALE\'');
    expect(sql.text).toContain('l.status = \'ACTIVE\'');
    expect(sql.text).toContain('l."deletedAt" IS NULL');
    expect(sql.text).toContain('c.hidden = false');
    expect(sql.text).toContain('u."suspendedAt" IS NULL');
    expect(sql.text).toContain('l.price > 0');
    expect(sql.text).not.toContain(input.name);
    expect(sql.values).toContain('ikea');
    expect(sql.values).toContain('antilop');
    query.mockResolvedValue([]);
    expect(await service.find(input)).toEqual({ matchLevel: null, listings: [] });
  });
});
