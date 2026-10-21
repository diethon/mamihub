import { ConfigService } from '@nestjs/config';
import { TavilyMarketProvider } from './tavily-market.provider.js';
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
  it('uses one bounded basic search and only source content, not generated answers', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ results: [product()], answer: 'Price is 10000 VND' }) });
    vi.stubGlobal('fetch', fetcher);
    const result = await new TavilyMarketProvider(config()).findComparableProducts(query);
    expect(result).toMatchObject([{ price: 3500000, condition: 'NEW', sourceUrl: 'https://shop.example/spectra-s1' }]);
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, request] = fetcher.mock.calls[0];
    expect(url).toBe('https://api.tavily.com/search');
    expect(request.headers.Authorization).toBe('Bearer test-only');
    expect(JSON.parse(request.body)).toMatchObject({ search_depth: 'basic', auto_parameters: false, include_answer: false, include_raw_content: false, max_results: 5,
      country: 'vietnam', language: 'vi', exclude_domains: ['youtube.com', 'facebook.com', 'tiktok.com'] });
    expect(request.body).not.toMatch(/sellerPrice|originalPrice|userId|test-only/);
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
    expect(fetcher).toHaveBeenCalledTimes(1);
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
