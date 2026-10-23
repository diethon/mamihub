import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import { externalMarketConfig } from './external-market.config.js';
import { OpenRouterWebSearchMarketProvider } from './openrouter-web-search-market.provider.js';
import { buildWebMarketQuery, extractVndSearchPrice, referencesFromSearchAnnotations } from './openrouter-web-search.validation.js';
import { HttpExternalMarketProvider } from './http-external-market.provider.js';
import { resolveExternalMarketProvider } from './external-market-provider.resolver.js';
import { buildMarketSearchQuery, normalizeExternalReferences } from './external-market.validation.js';
import { ExternalMarketCacheService } from './external-market-cache.service.js';
import { MarketReferenceService, marketStatistics } from './market-reference.service.js';
import { PricingSuggestionService } from './pricing-suggestion.service.js';
import { PricingBaselineService } from './pricing-baseline.service.js';
import type { PrismaService } from '../../database/prisma.service.js';
import type { PricingSuggestionDto } from './pricing.dto.js';

const input = { listingType: 'SALE', name: 'Ghế ăn IKEA ANTILOP', brand: 'IKEA', model: 'ANTILOP', categoryId: 'chairs', condition: 'LIKE_NEW', usageDuration: 'SIX_TO_TWELVE_MONTHS', hasDefects: false, sellerPrice: 550000, originalPrice: 690000 } satisfies PricingSuggestionDto;
const query = buildMarketSearchQuery(input, 'Ghế ăn trẻ em');
const joie = { ...input, name: 'Ghế rung trẻ em Joie Dreamer', brand: 'Joie Dreamer', model: 'Joie Dreamer', originalPrice: 2500000 };
const joieQuery = buildMarketSearchQuery(joie, 'Thiết bị cho bé');
const config = new ConfigService({ EXTERNAL_MARKET_ENABLED: true, EXTERNAL_MARKET_PROVIDER: 'openrouter_web_search', OPENROUTER_API_KEY: 'test-only', OPENROUTER_MODEL: 'configured/tool-model' });
function citation(index = 0, title = 'Ghế ăn IKEA ANTILOP', content = 'Sản phẩm mới. Giá: 450.000đ', url = `https://market.example/chair-${index}`) {
  return { type: 'url_citation', url_citation: { title, content, url, start_index: 0, end_index: 20 } };
}
function envelope(annotations: unknown[] = [citation()]) {
  return { choices: [{ message: { content: 'A model-written price 9999999 is never used.', annotations } }], usage: { server_tool_use: { web_search_requests: 1 } } };
}
describe('source snippet price extraction and market matching', () => {
  it('repairs duplicated Joie metadata and prioritizes the product type in the title', () => {
    expect(joieQuery).toMatchObject({ brand: 'joie dreamer', model: null, category: 'Thiết bị cho bé' });
    expect(buildWebMarketQuery(joieQuery)).toBe('joie dreamer ghế rung giá việt nam');
    expect(buildWebMarketQuery(joieQuery)).not.toContain('joie dreamer joie dreamer');
    expect(buildWebMarketQuery(joieQuery)).not.toContain('thiết bị cho bé');
    expect(buildMarketSearchQuery({ name: joie.name }, 'Thiết bị cho bé')).toMatchObject({ brand: null, model: null });
    expect(buildMarketSearchQuery({ name: `${joie.name} chính hãng` }, 'Thiết bị cho bé')).toMatchObject({ brand: null, model: null });
    expect(buildMarketSearchQuery({ name: 'Ghế rung Unknown Company', brand: 'Unknown Company', model: 'Unknown Company' }, '')).toMatchObject({ brand: 'unknown company', model: null });
  });
  it('strips contact information from public search fields', () => {
    const safe = buildMarketSearchQuery({ name: `${joie.name} test@example.com 0901234567`, brand: 'Joie', model: 'Dreamer' }, 'Thiết bị cho bé');
    expect(buildWebMarketQuery(safe)).not.toMatch(/example|0901234567/);
  });
  it.each([['1.950.000đ', 1950000], ['1.950.000 đ', 1950000], ['1,950,000đ', 1950000], ['1.950.000 VNĐ', 1950000], ['1,95 triệu', 1950000], ['2 triệu', 2000000]] as const)('extracts Vietnamese market price %s', (price, amount) => {
    expect(extractVndSearchPrice(`Ghế rung Joie Dreamer giá ${price}`)).toEqual({ price: amount });
  });
  it('distinguishes missing prices, ambiguous prices, wrong models and accessories; deduplicates merchant/product/price', () => {
    const parsed = referencesFromSearchAnnotations([
      citation(0, joie.name, 'Giá 1,95 triệu', 'https://shop-a.example/dreamer'),
      citation(1, 'Ghế rung Joie Dreamer', 'Giá 1.950.000đ', 'https://shop-a.example/dreamer?utm_source=test'),
      citation(2, 'Joie Dreamer', 'Giá 1.950.000đ', 'https://shop-a.example/another-product-path'),
      citation(3, 'Ghế rung Joie Dreamer', 'Giá 2 triệu', 'https://shop-b.example/dreamer'),
      citation(4, 'Joie Dreamer', 'Liên hệ để biết giá'),
      citation(5, 'Joie Dreamer', 'Trả góp 150.000đ/tháng'),
      citation(6, 'Ghế rung Joie Serina', 'Giá 2 triệu'),
      citation(7, 'Vỏ bọc Joie Dreamer', 'Giá 150.000đ'),
    ], joieQuery, 8);
    expect(parsed.received).toBe(8);
    expect(parsed.references).toHaveLength(2);
    expect(parsed.references[0]).toMatchObject({ brand: 'joie dreamer', source: 'shop-a.example', sourceUrl: 'https://shop-a.example/dreamer', price: 1950000 });
    expect(parsed.rejected).toEqual({ DUPLICATE: 1, NO_PRICE: 1, AMBIGUOUS_PRICE: 1, WRONG_PRODUCT: 2, ACCESSORY: 1 });
  });
  it.each([['Như mới, giá 420.000đ', 'LIKE_NEW'], ['Like new: 420.000đ', 'LIKE_NEW'], ['Còn tốt, giá 420.000đ', 'GOOD'], ['Đã dùng nhiều, giá 420.000đ', 'USED']] as const)('retains specific condition from source %s', (content, condition) => {
    expect(referencesFromSearchAnnotations([citation(0, undefined, content)], query, 5).references[0]?.condition).toBe(condition);
  });
  it.each(['450.000đ', '450.000 ₫', '450000 VND', '450,000 VNĐ'])('extracts explicit VND %s', value => {
    expect(extractVndSearchPrice(`Ghế IKEA ANTILOP 6 tháng, giá ${value}`)).toEqual({ price: 450000 });
  });
  it.each(['Giá từ 150.000đ - sản phẩm chính 699.000đ', 'Giá 390.000 - 450.000đ', 'Giá từ 450.000đ', '450.000đ và phí ship 30.000đ', '100 USD', '$450', 'Giá 450.00đ', '0đ', 'Model 123456, dùng 6 tháng', '450k', '450000'])('rejects ambiguous/unsupported/unmarked source %s', value => {
    expect(extractVndSearchPrice(value)).toHaveProperty('rejection');
  });
  it('rejects accessories, wrong models, currency, duplicate tracking URLs and malformed sources', () => {
    const parsed = referencesFromSearchAnnotations([
      citation(), citation(1, 'Tray for IKEA ANTILOP', '150.000đ'),
      citation(2, 'Ghế ăn IKEA LANGUR', '420.000đ'), citation(3, undefined, '120 USD'),
      citation(4, undefined, undefined, 'https://market.example/chair-0?utm_source=duplicate'),
      citation(5, undefined, undefined, 'javascript:bad'),
    ], query, 10);
    expect(parsed.references).toHaveLength(1);
    expect(parsed.rejected).toMatchObject({ ACCESSORY: 1, WRONG_MODEL: 1, UNSUPPORTED_CURRENCY: 1, DUPLICATE: 1, INVALID_SNIPPET: 1 });
    expect(parsed.references[0]).toMatchObject({ price: 450000, condition: 'NEW', source: 'market.example' });
    expect(parsed.references[0]).not.toHaveProperty('content');
  });
  it('keeps genuine accessory searches and complete chairs with bundled tray, identifies used metadata', () => {
    const accessory = buildMarketSearchQuery({ name: 'Tray for IKEA ANTILOP', brand: 'IKEA', model: 'ANTILOP' }, 'Phụ kiện');
    expect(referencesFromSearchAnnotations([citation(0, 'Tray for IKEA ANTILOP', '150.000đ')], accessory, 5).references).toHaveLength(1);
    expect(referencesFromSearchAnnotations([citation(0, 'IKEA ANTILOP high chair with tray', 'Used product: 420.000đ')], query, 5).references[0]?.condition).toBe('USED');
    expect(normalizeExternalReferences([{ title: 'Cushion for IKEA ANTILOP', price: 150000, currency: 'VND', source: 'test' }], query)).toEqual([]);
  });
  it('builds one short Vietnamese query without seller-specific data', () => {
    expect(buildWebMarketQuery(query)).toBe('ikea antilop ghế ăn giá việt nam');
    expect(buildWebMarketQuery(query)).not.toContain('550000');
  });
});

describe('OpenRouter web search adapter (mock HTTP)', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  it('defaults to five candidates and honors configuration up to eight', () => {
    expect(externalMarketConfig(config)).toMatchObject({ timeoutMs: 15000, searchEngine: 'exa', maxResults: 5 });
    expect(externalMarketConfig(new ConfigService({ MARKET_SEARCH_TIMEOUT_MS: 12000, EXTERNAL_MARKET_TIMEOUT_MS: 8000, MARKET_SEARCH_ENGINE: 'parallel', EXTERNAL_MARKET_MAX_RESULTS: 50 }))).toMatchObject({ timeoutMs: 12000, searchEngine: 'parallel', maxResults: 8 });
    expect(externalMarketConfig(new ConfigService({ EXTERNAL_MARKET_MAX_RESULTS: 8 })).maxResults).toBe(8);
  });
  it('logs timeout separately from successful filtering with no accepted results', async () => {
    const logs = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const deadline = vi.spyOn(AbortSignal, 'timeout');
    const fetcher = vi.fn().mockRejectedValue(new DOMException('deadline', 'TimeoutError'));
    vi.stubGlobal('fetch', fetcher);
    const provider = new OpenRouterWebSearchMarketProvider(config);
    await expect(provider.findComparableProducts(joieQuery)).rejects.toThrow();
    expect(deadline).toHaveBeenCalledWith(15000);
    expect(logs).toHaveBeenLastCalledWith(expect.objectContaining({ searchEngine: 'exa', searchQuery: 'joie dreamer ghế rung giá việt nam', timeoutMs: 15000, searchResultsReceived: 0, searchResultsAccepted: 0, failureReason: 'TIMEOUT', searchPhase: 'REQUESTING', upstreamResponseLatencyMs: null, responseReadLatencyMs: null, success: false }));
    fetcher.mockResolvedValue(new Response(JSON.stringify(envelope([citation(0, joie.name, 'Liên hệ')]))));
    expect(await provider.findComparableProducts(joieQuery)).toEqual([]);
    expect(logs).toHaveBeenLastCalledWith(expect.objectContaining({ searchResultsReceived: 1, searchResultsAccepted: 0, rejectionReasons: { NO_PRICE: 1 }, searchPhase: 'COMPLETE', upstreamResponseLatencyMs: expect.any(Number), responseReadLatencyMs: expect.any(Number), success: true }));
    expect(logs.mock.calls.at(-1)?.[0]).not.toHaveProperty('failureReason');
    expect(JSON.stringify(logs.mock.calls)).not.toContain('test-only');
  });
  it('uses the server tool once, bounded snippets, configured model and only source annotations', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify(envelope(Array.from({length:8}, (_, index) => citation(index, undefined, `Giá ${450000 + index * 1000}đ`))))));
    vi.stubGlobal('fetch', fetcher);
    const provider = new OpenRouterWebSearchMarketProvider(new ConfigService({ EXTERNAL_MARKET_ENABLED: true, OPENROUTER_API_KEY: 'test-only', OPENROUTER_MODEL: 'pricing-model', OPENROUTER_SEARCH_MODEL: 'configured/search-model' }));
    expect(await provider.findComparableProducts(query)).toHaveLength(5);
    expect(fetcher).toHaveBeenCalledOnce();
    const request = JSON.parse(fetcher.mock.calls[0][1].body as string) as Record<string, unknown>;
    expect(request).toMatchObject({ model: 'configured/search-model', max_tool_calls: 1, reasoning: { enabled: false }, provider: { require_parameters: true }, tools: [{ type: 'openrouter:web_search', parameters: { engine: 'exa', max_uses: 1, max_results: 5, max_total_results: 5, search_context_size: 'low', max_characters: 1500 } }] });
    expect(request).not.toHaveProperty('plugins');
    expect(JSON.stringify(request)).not.toContain('550000');
  });
  it.each([401, 402, 429, 500, 503])('rejects HTTP %s without disclosing upstream bodies', async status => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('private upstream content', { status })));
    await expect(new OpenRouterWebSearchMarketProvider(config).findComparableProducts(query)).rejects.toThrow(`HTTP ${status}`);
  });
  it('accepts the current server_tool_use_details response including source annotations when text is truncated', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ ...envelope(), choices: [{ finish_reason: 'length', message: { content: null, annotations: [citation()] } }], usage: { server_tool_use_details: { web_search_requests: 1, tool_calls_requested: 1, tool_calls_executed: 1 } } }))));
    expect(await new OpenRouterWebSearchMarketProvider(config).findComparableProducts(query)).toHaveLength(1);
  });
  it.each([0, 2, '1', null])('rejects invalid current search counter %s', async count => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ ...envelope(), usage: { server_tool_use_details: { web_search_requests: count } } }))));
    await expect(new OpenRouterWebSearchMarketProvider(config).findComparableProducts(query)).rejects.toMatchObject({ failureReason: 'SEARCH_NOT_EXECUTED' });
  });
  it('rejects conflicting legacy/current counters', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ ...envelope(), usage: { server_tool_use_details: { web_search_requests: 0 }, server_tool_use: { web_search_requests: 1 } } }))));
    await expect(new OpenRouterWebSearchMarketProvider(config).findComparableProducts(query)).rejects.toMatchObject({ failureReason: 'SEARCH_NOT_EXECUTED' });
  });
  it.each([{}, { choices: [{}] }, { ...envelope(), usage: { server_tool_use: { web_search_requests: 0 } } }, { ...envelope(), usage: { server_tool_use: { web_search_requests: 2 } } }])('rejects malformed response or unavailable tool', async value => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(value))));
    await expect(new OpenRouterWebSearchMarketProvider(config).findComparableProducts(query)).rejects.toThrow();
  });
  it('handles timeout, invalid JSON, missing key and successful empty search', async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error('Timeout'));
    vi.stubGlobal('fetch', fetcher);
    await expect(new OpenRouterWebSearchMarketProvider(config).findComparableProducts(query)).rejects.toThrow('Timeout');
    fetcher.mockResolvedValue(new Response('{bad json'));
    await expect(new OpenRouterWebSearchMarketProvider(config).findComparableProducts(query)).rejects.toThrow();
    await expect(new OpenRouterWebSearchMarketProvider(new ConfigService({ EXTERNAL_MARKET_ENABLED: true })).findComparableProducts(query)).rejects.toThrow('unavailable');
    fetcher.mockResolvedValue(new Response(JSON.stringify(envelope([]))));
    expect(await new OpenRouterWebSearchMarketProvider(config).findComparableProducts(query)).toEqual([]);
  });
  it('resolves both adapters and rejects unknown enabled provider', () => {
    const web = new OpenRouterWebSearchMarketProvider(config);
    const http = new HttpExternalMarketProvider(config);
    expect(resolveExternalMarketProvider(config, web, http)).toBe(web);
    expect(resolveExternalMarketProvider(new ConfigService({ EXTERNAL_MARKET_ENABLED: true, EXTERNAL_MARKET_PROVIDER: 'http_json' }), web, http)).toBe(http);
    expect(() => resolveExternalMarketProvider(new ConfigService({ EXTERNAL_MARKET_ENABLED: true, EXTERNAL_MARKET_PROVIDER: 'unknown' }), web, http)).toThrow('EXTERNAL_MARKET_PROVIDER');
  });
});

describe('real adapter through market/cache/baseline flow (mock network and Prisma)', () => {
  afterEach(() => vi.unstubAllGlobals());
  function setup(count = 2, overrides: Record<string, unknown> = {}) {
    let record: { results: unknown; expiresAt: Date } | null = null;
    const table = { findUnique: vi.fn(async () => record), upsert: vi.fn(async (request: { create: { results: unknown; expiresAt: Date } }) => { record = request.create; }) };
    const db = { externalMarketCache: table, category: { findFirst: vi.fn().mockResolvedValue({ name: query.category }) } } as unknown as PrismaService;
    const settings = new ConfigService({ EXTERNAL_MARKET_ENABLED: true, EXTERNAL_MARKET_PROVIDER: 'openrouter_web_search', OPENROUTER_API_KEY: 'test-only', OPENROUTER_MODEL: 'configured/tool-model', ...overrides });
    const own = { references: vi.fn().mockResolvedValue({ ...marketStatistics(Array.from({length:count}, () => ({ name: input.name, brand: input.brand, model: input.model, categoryId: input.categoryId, price: 420000, condition: input.condition, usageDuration: input.usageDuration, hasDefects: false }))), matchLevel: 'BRAND_MODEL' }) };
    const provider = new OpenRouterWebSearchMarketProvider(settings);
    const service = new MarketReferenceService(own, provider, settings, new ExternalMarketCacheService(db, settings));
    const ai = { analyzePricing: vi.fn().mockRejectedValue(new Error('Optional pricing AI unavailable')) };
    return { table, service, ai, suggestion: new PricingSuggestionService(db, service, new PricingBaselineService(), ai, settings), expire: () => { if (record) record.expiresAt = new Date(0); } };
  }
  it.each(['TIMEOUT', 'NETWORK_ERROR', 'UPSTREAM_UNAVAILABLE', 'RATE_LIMITED'] as const)('never caches transient %s and preserves it in the pricing response', async reason => {
    const error = reason === 'TIMEOUT' ? new DOMException('deadline', 'TimeoutError') : new TypeError('network unavailable');
    const fetcher = reason === 'UPSTREAM_UNAVAILABLE' || reason === 'RATE_LIMITED' ? vi.fn().mockImplementation(() => Promise.resolve(new Response('unavailable', { status: reason === 'RATE_LIMITED' ? 429 : 503 }))) : vi.fn().mockRejectedValue(error);
    vi.stubGlobal('fetch', fetcher);
    const f = setup(0);
    expect(await f.suggestion.suggest(joie)).toMatchObject({ marketSearchAttempted: true, marketSearchSuccess: false, marketSearchFailureReason: reason, pricingMethod: 'RULE_FALLBACK', confidence: 'LOW', marketSources: { internalCount: 0, externalCount: 0 } });
    expect(f.table.upsert).not.toHaveBeenCalled();
    expect(fetcher).toHaveBeenCalledOnce();
    await f.suggestion.suggest(joie);
    expect(fetcher).toHaveBeenCalledTimes(2); // Next click is eligible; no negative failure cache or automatic retry.
  });
  it('Joie search returns real external sources and stores them for 24 hours', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify(envelope([
      citation(0, joie.name, 'Sản phẩm mới. Giá 1,95 triệu', 'https://shop-a.example/dreamer'), citation(1, joie.name, 'Sản phẩm mới. Giá 2 triệu', 'https://shop-b.example/dreamer'),
    ]))))));
    const f = setup(0);
    const started = Date.now();
    expect(await f.suggestion.suggest(joie)).toMatchObject({ pricingMethod: 'EXTERNAL_MARKET', marketSearchAttempted: true, marketSearchSuccess: true, marketSources: { internalCount: 0, externalCount: 2 } });
    const expiry = f.table.upsert.mock.calls[0][0].create.expiresAt.getTime();
    expect(expiry).toBeGreaterThanOrEqual(started + 86400000);
    expect(expiry).toBeLessThanOrEqual(Date.now() + 86400000);
  });
  it('caches a successful rejected search for at most five minutes', async () => {
    const fetcher = vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify(envelope([citation(0, 'Ghế rung Joie Serina', 'Giá 2 triệu')])))));
    vi.stubGlobal('fetch', fetcher);
    const f = setup(0);
    const started = Date.now();
    expect(await f.suggestion.suggest(joie)).toMatchObject({ marketSearchAttempted: true, marketSearchSuccess: true, pricingMethod: 'RULE_FALLBACK' });
    expect(f.table.upsert.mock.calls[0][0].create.results).toEqual([]);
    const expiry = f.table.upsert.mock.calls[0][0].create.expiresAt.getTime();
    expect(expiry).toBeGreaterThanOrEqual(started + 300000);
    expect(expiry).toBeLessThanOrEqual(Date.now() + 300000);
    await f.suggestion.suggest(joie);
    expect(fetcher).toHaveBeenCalledOnce();
    expect(f.table.upsert).toHaveBeenCalledOnce();
    f.expire();
    await f.suggestion.suggest(joie);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it.each([5, 8])('internal=%s skips cache and search', async count => {
    const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
    const f = setup(count); await f.service.references(input, query.category);
    expect(f.table.findUnique).not.toHaveBeenCalled(); expect(fetcher).not.toHaveBeenCalled();
  });
  it('five usable internal comparables skip search even if an old environment threshold is larger', async () => {
    const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
    const f = setup(5, { AI_PRICING_MIN_INTERNAL_COMPARABLES: 8 });
    await f.service.references(input, query.category);
    expect(f.table.findUnique).not.toHaveBeenCalled(); expect(fetcher).not.toHaveBeenCalled();
  });
  it('searches once on miss, caches sources for another seller and refreshes expired data', async () => {
    const fetcher = vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify(envelope([citation()])))));
    vi.stubGlobal('fetch', fetcher);
    const f = setup();
    const onStage = vi.fn();
    expect((await f.service.references(input, query.category, onStage)).summary?.external.references).toHaveLength(1);
    await f.service.references({ ...input, sellerPrice: 600000, usageDuration: 'OVER_TWO_YEARS' }, query.category, onStage);
    expect(onStage).toHaveBeenCalledExactlyOnceWith('MARKET_SEARCH');
    expect(fetcher).toHaveBeenCalledOnce();
    expect(f.table.findUnique.mock.calls[0]).toEqual(f.table.findUnique.mock.calls[1]);
    expect(f.table.upsert).toHaveBeenCalledOnce();
    f.expire(); await f.service.references(input, query.category);
    expect(fetcher).toHaveBeenCalledTimes(2); expect(f.table.upsert).toHaveBeenCalledTimes(2);
  });
  it('uses external-only data at 100%, and filters IQR before storing JSON', async () => {
    const values = [390000, 410000, 420000, 450000, 8000000];
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(envelope(values.map((price, index) => citation(index, undefined, `Sản phẩm mới. ${price} VND`)))))));
    const f = setup(0, { EXTERNAL_MARKET_MAX_RESULTS: 6 });
    const result = await f.service.references(input, query.category);
    expect(result.statistics.medianPrice).toBe(298800); // Retail estimate: 415000 × LIKE_NEW × 6–12 months.
    expect(result.summary?.internal.statistics.similarListingCount).toBe(0);
    expect(result.summary?.external.references).toHaveLength(4);
    expect(JSON.stringify(f.table.upsert.mock.calls[0])).not.toContain('8000000');
    expect(JSON.stringify(f.table.upsert.mock.calls[0])).not.toContain('Sản phẩm mới.');
  });
  it.each([429, 500])('search HTTP %s preserves internal baseline', async status => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('failure', { status })));
    expect(await setup().suggestion.suggest(input)).toMatchObject({ status: 'AVAILABLE', source: 'BASELINE', marketSources: { internalCount: 2, externalCount: 0 } });
  });
  it('malformed search falls back to original-price estimate without calling pricing AI; insufficient data never invents price', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(() => Promise.resolve(new Response('{}'))));
    const f = setup(0);
    expect(await f.suggestion.suggest(input)).toMatchObject({ status: 'AVAILABLE', source: 'BASELINE', confidence: 'LOW', similarListingCount: 0 });
    expect(f.ai.analyzePricing).not.toHaveBeenCalled();
    expect(await f.suggestion.suggest({ ...input, originalPrice: undefined })).toMatchObject({ status: 'INSUFFICIENT_DATA' });
    expect(f.table.upsert).not.toHaveBeenCalled();
  });
});
