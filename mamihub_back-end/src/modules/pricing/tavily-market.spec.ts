import { ConfigService } from '@nestjs/config';
import { TavilyMarketProvider } from './tavily-market.provider.js';
import { amountsInText } from './market-listing-extraction.js';
import { buildMarketSearchQuery } from './external-market.validation.js';
import { resolveExternalMarketProvider } from './external-market-provider.resolver.js';
import { HttpExternalMarketProvider } from './http-external-market.provider.js';
import { OpenRouterWebSearchMarketProvider } from './openrouter-web-search-market.provider.js';
import { validateEnvironment } from '../../config/env.validation.js';
import { testEnvironment } from '../../config/env.validation.spec.js';

const query = buildMarketSearchQuery({ name: 'Máy hút sữa Spectra S1', brand: 'Spectra', model: 'S1' }, 'Đồ dùng cho mẹ');
const config = (overrides = {}) => new ConfigService({ EXTERNAL_MARKET_ENABLED: true, EXTERNAL_MARKET_PROVIDER: 'tavily', TAVILY_API_KEY: 'test-only', ...overrides });
const product = (overrides = {}) => ({ title: 'Máy hút sữa Spectra S1', url: 'https://shop.example/spectra-s1', content: 'Hàng mới 100%. Giá bán: 3.500.000đ', ...overrides });

describe('direct search without an LLM search request', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('uses two bounded basic searches (classifieds for used, shops for new) and only source content', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ results: [product()], answer: 'Price is 10000 VND' }) });
    vi.stubGlobal('fetch', fetcher);
    const result = await new TavilyMarketProvider(config()).findComparableProducts(query);
    expect(result).toMatchObject([{ price: 3500000, condition: 'NEW', sourceUrl: 'https://shop.example/spectra-s1' }]);
    expect(fetcher).toHaveBeenCalledTimes(2);
    const [[url, used], [, fresh]] = fetcher.mock.calls;
    expect(url).toBe('https://api.tavily.com/search');
    expect(used.headers.Authorization).toBe('Bearer test-only');
    const base = { auto_parameters: false, include_answer: false, include_raw_content: false, max_results: 5, country: 'vietnam', language: 'vi' };
    expect(JSON.parse(used.body)).toMatchObject({ ...base, search_depth: 'advanced', include_domains: ['chotot.com', 'nhattao.com'] });
    expect(JSON.parse(used.body).query).toMatch(/ cũ giá$/u);
    expect(JSON.parse(fresh.body)).toMatchObject({ ...base, search_depth: 'basic', exclude_domains: expect.arrayContaining(['youtube.com', 'facebook.com', 'tiktok.com']) });
    for (const request of [used, fresh]) expect(request.body).not.toMatch(/sellerPrice|originalPrice|userId|test-only/);
  });
  it('keeps results from one search direction when the other fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: false, status: 500 }).mockResolvedValueOnce({ ok: true, json: async () => ({ results: [product()] }) }));
    expect(await new TavilyMarketProvider(config()).findComparableProducts(query)).toMatchObject([{ price: 3500000 }]);
  });
  it('rejects wrong models, accessories, missing/ambiguous prices and duplicates', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ results: [product(),
      product({ url: 'https://shop.example/spectra-s1?utm_source=test' }),
      product({ title: 'Van máy hút sữa Spectra S1', content: 'Giá: 45.000đ' }),
      product({ title: 'Máy hút sữa Spectra S2', content: 'Giá: 2.500.000đ' }),
      product({ content: 'Liên hệ để biết giá' }),
      product({ content: 'Giá từ 2.000.000đ đến 4.000.000đ' }),
    ] }) }));
    expect(await new TavilyMarketProvider(config({ EXTERNAL_MARKET_MAX_RESULTS: 8 })).findComparableProducts(query)).toHaveLength(1);
  });
  it('does not infer a new/used condition without source evidence', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ results: [product({ content: 'Giá bán 3.500.000đ' })] }) }));
    expect(await new TavilyMarketProvider(config()).findComparableProducts(query)).toMatchObject([{ condition: 'UNKNOWN' }]);
  });
  it('retains matching pages without prices or with ambiguous prices without making them comparables', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ results: [
      product({ content: 'Liên hệ để biết giá' }),
      product({ url: 'https://other.example/s1', content: 'Giá từ 2.000.000đ đến 4.000.000đ' }),
      product({ title: 'Máy hút sữa Spectra S2', url: 'https://wrong.example/s2', content: 'Liên hệ' }),
    ] }) }));
    const result = await new TavilyMarketProvider(config()).searchProducts(query);
    expect(result.references).toEqual([]);
    expect(result.matchedProducts).toEqual([
      { title: 'Máy hút sữa Spectra S1', sourceUrl: 'https://shop.example/spectra-s1', price: null, condition: 'UNKNOWN' },
      { title: 'Máy hút sữa Spectra S1', sourceUrl: 'https://other.example/s1', price: null, condition: 'UNKNOWN' },
    ]);
  });
  it.each([401, 429, 432, 433, 500])('fails safely on HTTP %s without another provider call', async status => {
    const fetcher = vi.fn().mockResolvedValue({ ok: false, status }); vi.stubGlobal('fetch', fetcher);
    await expect(new TavilyMarketProvider(config()).findComparableProducts(query)).rejects.toMatchObject({ httpStatus: status });
    expect(fetcher).toHaveBeenCalledTimes(2); // the two fixed search directions, no other provider
  });
  it('makes no network requests if disabled or missing a key', async () => {
    const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
    expect(await new TavilyMarketProvider(config({ EXTERNAL_MARKET_ENABLED: false })).findComparableProducts(query)).toEqual([]);
    await expect(new TavilyMarketProvider(config({ TAVILY_API_KEY: '' })).findComparableProducts(query)).rejects.toMatchObject({ failureReason: 'UNCONFIGURED' });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('rejects invalid responses and propagates timeout for the existing baseline fallback', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ answer: '3500000' }) }));
    await expect(new TavilyMarketProvider(config()).findComparableProducts(query)).rejects.toMatchObject({ failureReason: 'INVALID_RESPONSE' });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('deadline', 'TimeoutError')));
    await expect(new TavilyMarketProvider(config()).findComparableProducts(query)).rejects.toMatchObject({ name: 'TimeoutError' });
  });
  it('registers the provider and accepts missing keys without disabling the app', () => {
    const settings = config(); const provider = new TavilyMarketProvider(settings);
    expect(resolveExternalMarketProvider(settings, new OpenRouterWebSearchMarketProvider(settings), new HttpExternalMarketProvider(settings), provider)).toBe(provider);
    expect(validateEnvironment({ ...testEnvironment(), EXTERNAL_MARKET_PROVIDER: 'tavily', EXTERNAL_MARKET_ENABLED: 'true' })).toMatchObject({ EXTERNAL_MARKET_PROVIDER: 'tavily' });
    expect(() => validateEnvironment({ ...testEnvironment(), TAVILY_API_KEY: 1 })).toThrow('TAVILY_API_KEY');
  });
});

describe('AI listing extraction over search results', () => {
  afterEach(() => vi.unstubAllGlobals());
  const chotot = { title: 'Realme GT 7 Pro cũ', url: 'https://www.chotot.com/mua-ban-x', content: 'Máy hút sữa Spectra S1. Đã sử dụngĐồ cho mẹ. 2.500.000 đ. Máy hút sữa Spectra S1 như mới, pass 2tr8. Van Spectra S1 45.000 đ' };
  const ai = (items: unknown[]) => ({ ok: true, status: 200, json: async () => ({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ items }) } }] }) });
  const aiConfig = () => config({ AI_PRICING_ENABLED: 'true', OPENROUTER_API_KEY: 'ai-test-only', OPENROUTER_MODEL: 'test/model' });
  it('keeps several listings from one classifieds page and rejects invented, accessory and unsupported prices', async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ results: [chotot] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ results: [] }) })
      .mockResolvedValueOnce(ai([
        { r: 0, title: 'Máy hút sữa Spectra S1', price: 2500000, condition: 'USED_UNSPECIFIED', same: true },
        { r: 0, title: 'Máy hút sữa Spectra S1 như mới', price: 2800000, condition: 'LIKE_NEW', same: true },
        { r: 0, title: 'Van Spectra S1', price: 45000, condition: 'NEW', same: false },
        { r: 0, title: 'Máy hút sữa Spectra S1', price: 1900000, condition: 'GOOD', same: true }, // price not in text
        { r: 0, title: 'Máy hút sữa Medela Swing', price: 2500000, condition: 'GOOD', same: true }, // title not in text
        { r: 7, title: 'Máy hút sữa Spectra S1', price: 2500000, condition: 'GOOD', same: true }, // no such result
      ]));
    vi.stubGlobal('fetch', fetcher);
    const result = await new TavilyMarketProvider(aiConfig()).findComparableProducts(query);
    expect(result).toMatchObject([{ price: 2500000, condition: 'GOOD', source: 'chotot.com' }, { price: 2800000, condition: 'LIKE_NEW' }]);
    expect(result).toHaveLength(2);
    expect(fetcher.mock.calls[2][0]).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect(fetcher.mock.calls[2][1].body).not.toMatch(/sellerPrice|originalPrice|test-only/);
  });
  it('falls back to rule extraction when the model fails', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ results: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ results: [product()] }) })
      .mockResolvedValueOnce({ ok: false, status: 429 }));
    expect(await new TavilyMarketProvider(aiConfig()).findComparableProducts(query)).toMatchObject([{ price: 3500000, condition: 'NEW' }]);
  });
  it('reads Vietnamese shorthand amounts', () => {
    expect([...amountsInText('pass 2tr5, giá 400k, còn 1,2 triệu, 3.500.000đ')]).toEqual(expect.arrayContaining([2500000, 400000, 1200000, 3500000]));
  });
});
