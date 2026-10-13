import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import type { PrismaService } from '../../database/prisma.service.js';
import { buildMarketSearchQuery } from './external-market.validation.js';
import { buildWebMarketQuery, extractVndSearchPrice, referencesFromSearchAnnotations } from './openrouter-web-search.validation.js';
import { ExternalMarketCacheService, externalMarketCacheKey } from './external-market-cache.service.js';
import { prepareMarketReference } from './market-evidence.js';
import { PricingBaselineService } from './pricing-baseline.service.js';
import { PricingSuggestionService } from './pricing-suggestion.service.js';
import type { MarketReferenceService } from './market-reference.service.js';
import type { PricingSuggestionDto } from './pricing.dto.js';
import type { ExternalPriceReference } from './pricing.types.js';
import { pricingConfidence } from './pricing.policy.js';
import { UNKNOWN_PRICING_REASON } from './pricing-explanation.js';

const input = { listingType: 'SALE', name: 'Nôi cũi đa năng 6 chế độ Chilux Peace Natural', categoryId: 'cribs', brand: 'Chilux', model: 'Peace Natural',
  condition: 'LIKE_NEW', usageDuration: 'SIX_TO_TWELVE_MONTHS', originalPrice: 4500000, sellerPrice: 3000000, hasDefects: false } satisfies PricingSuggestionDto;
const query = buildMarketSearchQuery(input, 'Thiết bị cho bé');
const citation = (content: string, title = input.name) => ({ type: 'url_citation', url_citation: { title, url: 'https://shop.example/peace', content } });
const row = (condition: 'NEW' | 'GOOD' | 'UNKNOWN', price: number) => ({ name: input.name, brand: input.brand, model: input.model, categoryId: input.categoryId,
  price, condition, usageDuration: null, hasDefects: false, capturedAt: new Date().toISOString(), sourceKey: 'shop.example' });

describe('short identity queries and source-backed VND extraction', () => {
  it('recovers a unique hyphenated SKU for any declared brand and preserves wheel configuration', () => {
    const umoo = buildMarketSearchQuery({ name: 'Ghế ăn dặm cho bé Umoo Hàn Quốc UM-0506 không bánh xe', brand: 'Umoo', model: 'Umoo' }, 'Thiết bị cho bé');
    expect(umoo).toMatchObject({ brand: 'umoo', model: 'um-0506' });
    expect(buildWebMarketQuery(umoo)).toBe('umoo um-0506 ghế ăn dặm không bánh xe giá việt nam');
    const key = externalMarketCacheKey(umoo, 'category-thiet-bi-cho-be');
    expect(key).toContain('um 0506'); expect(key).toContain('wheels:without_wheels');
    const wheeled = { ...umoo, title: umoo.title.replace('không bánh xe', 'có bánh xe') };
    expect(externalMarketCacheKey(wheeled, 'category-thiet-bi-cho-be')).not.toBe(key);
    const other = { ...umoo, model: 'um-0507', title: umoo.title.replace('0506', '0507') };
    expect(externalMarketCacheKey(other, 'category-thiet-bi-cho-be')).not.toBe(key);
    expect(referencesFromSearchAnnotations([citation('Giá bán 735.000đ', 'Ghế ăn Umoo UM0506 không bánh xe')], umoo, 5).references).toHaveLength(1);
    for (const title of ['Ghế ăn Umoo UM-0507 không bánh xe', 'Ghế ăn Umoo UM-0506 có bánh xe', 'Ghế ăn Umoo không bánh xe']) {
      expect(referencesFromSearchAnnotations([citation('Giá bán 735.000đ', title)], umoo, 5).references).toEqual([]);
    }
    const unknownBrand = buildMarketSearchQuery({ name: 'Ghế ăn Example Brand AB-123 không có bánh xe', brand: 'Example Brand', model: null }, 'Ghế ăn');
    expect(unknownBrand.model).toBe('ab-123');
    const ambiguous = buildMarketSearchQuery({ name: 'Ghế ăn Umoo UM-0506 hoặc UM-0507', brand: 'Umoo', model: 'Umoo' }, 'Ghế ăn');
    expect(ambiguous.model).toBeNull(); // No arbitrary model choice from a multiple-model title.
  });
  it.each([
    ['Zaracos Coron', 'Zaracos Coron'], ['Zaracos Coron', 'Coron'], ['Zaracos', 'Zaracos Coron'], ['Zaracos', 'Coron'],
  ])('repairs Zaracos identity (%s / %s) for matching, cache and one compact query', (brand, model) => {
    const product = { name: 'Xe đẩy Zaracos Coron', brand, model };
    const normalized = buildMarketSearchQuery(product, 'Thiết bị cho bé');
    expect(normalized).toMatchObject({ brand: brand.toLowerCase(), model: brand === model ? null : model.toLowerCase().replace(/^zaracos /, '') });
    expect(buildWebMarketQuery(normalized)).toBe('zaracos coron xe đẩy giá việt nam');
    expect(externalMarketCacheKey(normalized, 'category-thiet-bi-cho-be')).not.toContain('|zaracos coron|zaracos coron|');
    expect(referencesFromSearchAnnotations([citation('Sản phẩm mới. Giá bán 4.500.000đ', 'Xe đẩy Zaracos Coron')], normalized, 5).references).toHaveLength(1);
    expect(referencesFromSearchAnnotations([citation('Sản phẩm mới. Giá bán 4.500.000đ', 'Xe đẩy Zaracos Oral')], normalized, 5).references).toEqual([]);
  });
  it('keeps explicit Zaracos model codes/variants and avoids repeated trailing product types', () => {
    const coron = buildMarketSearchQuery({ name: 'Zaracos Coron 4606 xe đẩy', brand: 'Zaracos Coron 4606', model: 'Zaracos Coron 4606' }, 'Thiết bị cho bé');
    expect(coron).toMatchObject({ brand: 'zaracos coron 4606', model: null });
    expect(buildWebMarketQuery(coron)).toBe('zaracos coron 4606 xe đẩy giá việt nam');
    expect(referencesFromSearchAnnotations([citation('Giá bán 4.500.000đ', 'Zaracos Coron 4608')], coron, 5).references).toEqual([]);
    const unknown = buildMarketSearchQuery({ name: 'Xe đẩy Unknown Company', brand: 'Unknown Company', model: 'Unknown Company' }, 'Thiết bị cho bé');
    expect(unknown).toMatchObject({ brand: 'unknown company', model: null });
    expect(buildWebMarketQuery(unknown)).toBe('unknown company xe đẩy giá việt nam');
  });
  it('separates codes in title even when model metadata contains only the series', () => {
    const coron = buildMarketSearchQuery({ name: 'Xe đẩy Zaracos Coron 4606', brand: 'Zaracos', model: 'Coron' }, 'Xe đẩy');
    const other = { ...coron, title: coron.title.replace('4606', '4608') };
    expect(externalMarketCacheKey(coron, 'strollers')).toContain('|code:4606');
    expect(externalMarketCacheKey(coron, 'strollers')).not.toBe(externalMarketCacheKey(other, 'strollers'));
    expect(referencesFromSearchAnnotations([citation('Giá bán 4.500.000đ', 'Xe đẩy Zaracos Coron 4608')], coron, 5).references).toEqual([]);
    expect(referencesFromSearchAnnotations([citation('Giá bán 4.500.000đ', 'Xe đẩy Zaracos Coron')], coron, 5).references).toEqual([]);
    expect(referencesFromSearchAnnotations([citation('Giá bán 4.500.000đ', 'Xe đẩy Zaracos Coron 4606')], coron, 5).references).toHaveLength(1);
    const usage = buildMarketSearchQuery({ name: 'Xe đẩy Zaracos Coron đã dùng 4606 ngày', brand: 'Zaracos', model: 'Coron' }, 'Xe đẩy');
    expect(externalMarketCacheKey(usage, 'strollers')).not.toContain('code:');
  });
  it('keeps Chilux Peace Natural and removes marketing prose, including full-width/unicode input', () => {
    expect(buildWebMarketQuery(query)).toBe('chilux peace natural nôi cũi giá việt nam');
    expect(buildWebMarketQuery(buildMarketSearchQuery({ name: input.name.normalize('NFD'), brand: 'Ｃｈｉｌｕｘ', model: 'Peace Natural' }, 'Thiết bị cho bé'))).toBe('chilux peace natural nôi cũi giá việt nam');
    expect(buildWebMarketQuery(buildMarketSearchQuery({ name: input.name }, query.category))).toBe('nôi cũi chilux peace natural giá việt nam');
    const variant = buildMarketSearchQuery({ ...input, model: 'Peace' }, query.category);
    expect(buildWebMarketQuery(variant)).toBe('chilux peace natural nôi cũi giá việt nam');
    expect(buildWebMarketQuery(buildMarketSearchQuery({ ...input, brand: 'Chilux®', model: 'Peace' }, query.category))).toBe('chilux peace natural nôi cũi giá việt nam');
    expect(externalMarketCacheKey(variant)).not.toBe(externalMarketCacheKey({ ...variant, title: variant.title.replace('natural', 'pro') }));
  });
  it.each(['1.290.000đ', '1,290,000 VND', '1 290 000 VNĐ', '1,29 triệu', '1.29 triệu đồng', '1 triệu 290 nghìn'])('normalizes %s', amount => {
    expect(extractVndSearchPrice(`Giá bán: ${amount}`)).toEqual({ price: 1290000 });
  });
  it.each([
    ['Giá cũ: 4.500.000đ. Giá bán: 3.200.000đ', 3200000],
    ['Giá khuyến mãi: 3.200.000đ; giá niêm yết: 4.500.000đ', 3200000],
    ['Giảm 15%, nay còn 1,29 triệu', 1290000],
    ['Giá bán: 3.200.000đ. Phí vận chuyển: 30.000đ', 3200000],
    ['Cập nhật 2026-10-08, đã dùng 6–12 tháng. Giá bán: 1.290.000đ', 1290000],
  ] as const)('selects a verified current amount in %s', (snippet, price) => {
    expect(extractVndSearchPrice(snippet)).toEqual({ price });
  });
  it.each(['Giá 2.300.000đ và 4.500.000đ', 'Giá cũ 4.500.000đ', 'Giá bán 3.200.000đ. 150.000đ',
    'Giá bán 3.200.000đ [...] Giá niêm yết 4.500.000đ', '1,29 triệu – 2 triệu', 'Giá khoảng 1,29 triệu', 'Giá thuê 150.000đ', 'Giá phụ kiện 150.000đ'])('keeps ambiguous/non-product evidence rejected: %s', snippet => {
    expect(extractVndSearchPrice(snippet)).toHaveProperty('rejection');
  });
  it('does not reject the complete product just for mentioning included accessories', () => {
    expect(referencesFromSearchAnnotations([citation('Sản phẩm mới, có phụ kiện đi kèm. Giá bán: 4.500.000đ')], query, 5).references[0]).toMatchObject({ price: 4500000, condition: 'NEW' });
  });
  it.each(['Đệm lót Chilux Peace Natural', 'Chilux Peace Pro', 'Combo Chilux Peace Natural', 'Cho thuê Chilux Peace Natural'])('rejects accessory/variant/combo/rental %s', title => {
    expect(referencesFromSearchAnnotations([citation('Giá bán: 1.290.000đ', title)], query, 5).references).toEqual([]);
  });
  it('classifies NEW, USED and UNKNOWN explicitly from source text', () => {
    for (const [content, condition] of [['Sản phẩm mới', 'NEW'], ['Nôi cũi cũ', 'USED'], ['Thông tin sản phẩm', 'UNKNOWN']] as const) {
      expect(referencesFromSearchAnnotations([citation(`${content}. Giá 2.300.000đ`)], query, 5).references[0]?.condition).toBe(condition);
    }
    expect(referencesFromSearchAnnotations([citation('Sản phẩm mới hoặc đã qua sử dụng. Giá 2.300.000đ')], query, 5).references[0]?.condition).toBe('UNKNOWN');
    expect(referencesFromSearchAnnotations([citation('Brand new hoặc like new. Giá 2.300.000đ')], query, 5).references[0]?.condition).toBe('UNKNOWN');
  });
});

describe('separate retail/used evidence and sparse pricing', () => {
  it('allows MEDIUM for several independent exact used sources, but keeps retail-only estimates LOW', () => {
    const rows = Array.from({ length: 5 }, (_, i) => ({ ...row('GOOD', 2300000), sourceKey: `shop-${i}` }));
    const market = prepareMarketReference(input, rows, 'BRAND_MODEL');
    const internal = prepareMarketReference(input, [], null);
    const external = { ...market, references: [], strongMatchCount: 5 };
    expect(pricingConfidence(input, { ...market, summary: { internal, external, combined: market.statistics } })).toBe('MEDIUM');
    const retail = prepareMarketReference(input, rows.map(item => ({ ...item, condition: 'NEW' as const })), 'BRAND_MODEL');
    expect(pricingConfidence(input, { ...retail, summary: { internal, external: { ...retail, references: [], strongMatchCount: 5 }, combined: retail.statistics } })).toBe('LOW');
  });
  it('calculates separate raw statistics and keeps retail out of a verified used market', () => {
    const market = prepareMarketReference(input, [row('NEW', 4500000), row('GOOD', 2300000), row('UNKNOWN', 1000000)], 'BRAND_MODEL');
    expect(market.conditionStatistics).toMatchObject({ NEW: { medianPrice: 4500000 }, USED: { medianPrice: 2300000 }, UNKNOWN: { medianPrice: 1000000 } });
    expect(market.statistics.similarListingCount).toBe(1);
    expect(market.samples?.[0].kind).toBe('USED');
    expect(market.statistics.medianPrice).toBe(Math.round(2300000 * 0.8 / 0.65));
  });
  it('uses retail depreciation when used data is absent; UNKNOWN alone is not retail evidence', () => {
    const baseline = new PricingBaselineService();
    const retail = prepareMarketReference(input, [row('NEW', 4500000)], 'BRAND_MODEL');
    expect(baseline.calculate(input, retail)?.recommendedPrice).toBe(3240000);
    const unknown = prepareMarketReference(input, [row('UNKNOWN', 4500000)], 'BRAND_MODEL');
    expect(baseline.calculate({ ...input, originalPrice: undefined }, unknown)).toBeNull();
    const noUsage = { ...input, usageDuration: null, originalPrice: undefined };
    expect(baseline.calculate(noUsage, prepareMarketReference(noUsage, [row('NEW', 4500000)], 'BRAND_MODEL'))).toBeNull();
    expect(baseline.calculate({ ...input, usageDuration: null }, prepareMarketReference({ ...input, usageDuration: null }, [], null))).toBeNull();
  });
  it.each([0, 1])('internal=0/external=%s stays LOW and never calls explanation AI', async count => {
    const external = { ...prepareMarketReference(input, count ? [row('GOOD', 2300000)] : [], 'BRAND_MODEL'), references: [], strongMatchCount: count };
    const internal = prepareMarketReference(input, [], null);
    const market = { ...external, summary: { internal, external, combined: external.statistics } };
    const ai = { analyzePricing: vi.fn() };
    const db = { category: { findFirst: vi.fn().mockResolvedValue({ name: query.category }) } };
    const service = new PricingSuggestionService(db as unknown as PrismaService, { references: vi.fn().mockResolvedValue(market) } as unknown as MarketReferenceService,
      new PricingBaselineService(), ai, new ConfigService());
    const result = await service.suggest(input);
    expect(result).toMatchObject({ status: 'AVAILABLE', confidence: 'LOW', source: 'BASELINE', marketSources: { internalCount: 0, externalCount: count } });
    expect(ai.analyzePricing).not.toHaveBeenCalled();
    if (result.status !== 'AVAILABLE') throw new Error('Expected estimate');
    expect(result.warnings?.join(' ')).toContain(count ? '1 giá tham khảo' : 'thông tin bạn cung cấp');
    expect(result.reasons.join(' ')).toContain('Như mới');
    if (!count) expect(await service.suggest({ ...input, originalPrice: undefined })).toMatchObject({ status: 'INSUFFICIENT_DATA' });
  });
  it('distinguishes a completed UNKNOWN-only search from timeout and a usable baseline from AI execution', async () => {
    const logs = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    try {
      const external = { ...prepareMarketReference(input, [row('UNKNOWN', 4500000)], 'BRAND_MODEL'), references: [], strongMatchCount: 0 };
      const internal = prepareMarketReference(input, [], null);
      const market = { ...external, marketSearchAttempted: true, marketSearchSuccess: true, summary: { internal, external, combined: external.statistics } };
      const ai = { analyzePricing: vi.fn() };
      const db = { category: { findFirst: vi.fn().mockResolvedValue({ name: query.category }) } };
      const service = new PricingSuggestionService(db as unknown as PrismaService, { references: vi.fn().mockResolvedValue(market) } as unknown as MarketReferenceService,
        new PricingBaselineService(), ai, new ConfigService());
      const insufficient = await service.suggest({ ...input, originalPrice: undefined });
      expect(insufficient).toMatchObject({ status: 'INSUFFICIENT_DATA', marketSearchSuccess: true, similarListingCount: 0, reasons: expect.arrayContaining([UNKNOWN_PRICING_REASON]) });
      expect(insufficient).not.toHaveProperty('marketSearchFailureReason');
      expect(logs).toHaveBeenLastCalledWith(expect.objectContaining({ success: false, pricingStatus: 'INSUFFICIENT_DATA', aiAttempted: false, aiSuccess: null }));
      expect(await service.suggest(input)).toMatchObject({ status: 'AVAILABLE', source: 'BASELINE', confidence: 'LOW' });
      expect(logs).toHaveBeenLastCalledWith(expect.objectContaining({ success: true, pricingStatus: 'AVAILABLE', aiAttempted: false, aiSuccess: null }));
      expect(ai.analyzePricing).not.toHaveBeenCalled();
    } finally { logs.mockRestore(); }
  });
});

describe('quality-based cache TTL', () => {
  afterEach(() => vi.useRealTimers());
  it.each([[0, 45], [1, 360], [2, 1440]] as const)('%s references expires after %s minutes', async (count, minutes) => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-08T00:00:00Z'));
    const table = { upsert: vi.fn().mockResolvedValue({}) };
    const cache = new ExternalMarketCacheService({ externalMarketCache: table } as unknown as PrismaService, new ConfigService());
    const refs: ExternalPriceReference[] = Array.from({ length: count }, (_, i) => ({ title: input.name, price: 2300000 + i * 1000, condition: 'USED', currency: 'VND', source: `shop-${i}`, capturedAt: new Date().toISOString() }));
    expect(await cache.set(externalMarketCacheKey(query), 'openrouter_web_search', query, refs)).toBe(true);
    expect(table.upsert.mock.calls[0][0].create.expiresAt.getTime() - Date.now()).toBe(minutes * 60000);
  });
});
