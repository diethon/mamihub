import { readFile } from 'node:fs/promises';
import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import type { PrismaService } from '../../database/prisma.service.js';
import type { PricingSuggestionDto } from './pricing.dto.js';
import { analyzeVndSearchPrice, extractVndSearchPrice } from './vnd-price.js';
import { buildMarketSearchQuery } from './external-market.validation.js';
import {
  buildWebMarketQuery,
  referencesFromSearchAnnotations,
  type SearchCandidateDiagnostic,
} from './openrouter-web-search.validation.js';
import { OpenRouterWebSearchMarketProvider } from './openrouter-web-search-market.provider.js';
import {
  parseOfficialRetailProduct,
  verifyOfficialRetail,
} from './official-retail-verification.js';
import {
  ExternalMarketCacheService,
  externalMarketCacheKey,
} from './external-market-cache.service.js';
import {
  MarketReferenceService,
  marketStatistics,
} from './market-reference.service.js';
import { PricingSuggestionService } from './pricing-suggestion.service.js';
import { PricingBaselineService } from './pricing-baseline.service.js';
import {
  safeMarketExcerpt,
  safeMarketSourceUrl,
} from './market-search-diagnostics.js';

vi.mock('./official-retail-verification.js', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('./official-retail-verification.js')
  >()),
  verifyOfficialRetail: vi.fn(),
}));
const recorded = JSON.parse(
  await readFile(
    new URL('./fixtures/chilux-openrouter-live.json', import.meta.url),
    'utf8',
  ),
) as { annotations: unknown[] };
const excerpts = JSON.parse(
  await readFile(
    new URL('./fixtures/retail-and-used-excerpts.json', import.meta.url),
    'utf8',
  ),
) as Record<'ikea' | 'joie', { title: string; url: string; content: string }>;
const html = await readFile(
  new URL('./fixtures/chilux-retail-product.html', import.meta.url),
  'utf8',
);
const input = {
  listingType: 'SALE',
  name: 'Nôi cũi đa năng 6 chế độ Chilux Peace Natural',
  brand: 'Chilux',
  model: 'Peace Natural',
  categoryId: 'cots',
  condition: 'LIKE_NEW',
  usageDuration: 'SIX_TO_TWELVE_MONTHS',
  originalPrice: 3980000,
  sellerPrice: 2500000,
} satisfies PricingSuggestionDto;
const query = buildMarketSearchQuery(input, 'Nôi cũi');
const url =
  'https://chilux.vn/san-pham/noi-cui-da-nang-6-che-do-chilux-peace-natural/';
const citation = (title: string, content: string, sourceUrl = url) => ({
  type: 'url_citation',
  url_citation: { title, content, url: sourceUrl },
});
const envelope = (annotations = recorded.annotations) => ({
  choices: [
    {
      message: {
        content: 'AI guessed price 1.000.000đ is never evidence',
        annotations,
      },
    },
  ],
  usage: { server_tool_use_details: { web_search_requests: 1 } },
});
const settings = (overrides: Record<string, unknown> = {}) =>
  new ConfigService({
    EXTERNAL_MARKET_ENABLED: true,
    EXTERNAL_MARKET_PROVIDER: 'openrouter_web_search',
    OPENROUTER_API_KEY: 'test-only',
    OPENROUTER_MODEL: 'qwen/qwen3.6-35b-a3b',
    ...overrides,
  });

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
  vi.mocked(verifyOfficialRetail).mockResolvedValue(
    parseOfficialRetailProduct(html, url, query),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('recorded source evidence and contextual amounts', () => {
  it.each([
    '4.500.000đ',
    '4.500.000 VNĐ',
    '4,5 triệu',
    '4.5 triệu đồng',
    '4 triệu 500 nghìn',
    '4.500.000',
  ])('reads %s with an explicit Vietnamese selling-price label', (value) => {
    expect(
      extractVndSearchPrice(`Chilux Peace Natural. Giá bán: ${value}`),
    ).toEqual({ price: 4500000 });
  });
  it('uses local current/old labels, tolerates unrelated omitted excerpts and rejects unclear relationships', () => {
    expect(
      extractVndSearchPrice(
        'Giá gốc 4.500.000đ. Giá bán 2.590.000đ [...] Gỗ thông New Zealand',
      ),
    ).toEqual({ price: 2590000 });
    expect(analyzeVndSearchPrice('4.500.000đ 2.590.000đ')).toMatchObject({
      detail: 'MULTIPLE_UNLABELLED_PRICES',
    });
    expect(
      analyzeVndSearchPrice('Giá gốc 4.500.000đ [...] Giá bán 2.590.000đ'),
    ).toMatchObject({ detail: 'OMITTED_EXCERPT_RELATIONSHIP' });
    expect(analyzeVndSearchPrice('Chilux 4.500.000')).toMatchObject({
      detail: 'MISSING_CURRENCY_CONTEXT',
    });
    expect(
      analyzeVndSearchPrice('Giá 4.500.000 ₫ – ... 4.740.000 ₫'),
    ).toMatchObject({ detail: 'PRICE_RANGE' });
    expect(
      analyzeVndSearchPrice('Giá bán: 4.500.000 - 5.000.000'),
    ).toMatchObject({ detail: 'PRICE_RANGE' });
    expect(
      analyzeVndSearchPrice('Giá bán: 4.500.000, giá khác 5.000.000'),
    ).toMatchObject({ detail: 'MULTIPLE_UNLABELLED_PRICES' });
    for (const malformed of ['4.500.000.50đ', '4.500.000.50', '4.500.000k', '4,5,000đ']) {
      expect(extractVndSearchPrice(`Giá bán: ${malformed}`)).toHaveProperty('rejection');
    }
  });
  it('reproduces the reported first-five rejection counts without making up an amount', () => {
    expect(buildWebMarketQuery(query)).toBe(
      'chilux peace natural nôi cũi giá việt nam',
    );
    const diagnostics: SearchCandidateDiagnostic[] = [];
    const result = referencesFromSearchAnnotations(
      recorded.annotations,
      query,
      5,
      (item) => diagnostics.push(item),
    );
    expect(result).toMatchObject({
      received: 5,
      references: [],
      rejected: { AMBIGUOUS_PRICE: 3, NO_PRICE: 2 },
    });
    expect(diagnostics[0]).toMatchObject({
      productMatched: true,
      matchingBasis: 'SOURCE_HEADING_AND_URL',
      classification: 'UNKNOWN',
      detail: 'PRICE_RANGE',
      detectedCurrency: 'VND',
    });
    expect(diagnostics[0].priceCandidates?.map((value) => value.price)).toEqual(
      [2590000, 4740000],
    );
    expect(diagnostics[2].detail).toBe('MULTIPLE_UNLABELLED_PRICES');
    expect(diagnostics[4].detail).toBe('NO_AMOUNT_IN_SOURCE');
  });
  it('restoring eight source excerpts alone does not resolve ambiguous prices', () => {
    expect(
      referencesFromSearchAnnotations(recorded.annotations, query, 8),
    ).toMatchObject({
      received: 8,
      references: [],
      rejected: { AMBIGUOUS_PRICE: 5, NO_PRICE: 2, WRONG_MODEL: 1 },
    });
  });
  it('uses actual public IKEA/Joie excerpts while retaining their condition evidence', () => {
    const ikea = buildMarketSearchQuery(
      { name: excerpts.ikea.title, brand: 'IKEA', model: 'ANTILOP' },
      'Ghế ăn',
    );
    const joie = buildMarketSearchQuery(
      { name: excerpts.joie.title, brand: 'Joie', model: 'Dreamer' },
      'Ghế rung',
    );
    expect(
      referencesFromSearchAnnotations(
        [
          citation(
            excerpts.ikea.title,
            excerpts.ikea.content,
            excerpts.ikea.url,
          ),
        ],
        ikea,
        5,
      ).references[0],
    ).toMatchObject({ price: 300000, condition: 'USED' });
    expect(
      referencesFromSearchAnnotations(
        [
          citation(
            excerpts.joie.title,
            excerpts.joie.content,
            excerpts.joie.url,
          ),
        ],
        joie,
        5,
      ).references[0],
    ).toMatchObject({ price: 3990000, condition: 'UNKNOWN' });
  });
  it('continues to reject model, variant, accessory, combo and rental mismatches', () => {
    const result = referencesFromSearchAnnotations(
      [
        citation('Chilux Peace Pro', 'Giá 2.590.000đ'),
        citation('Chilux Peace Natural Pro', 'Giá 2.590.000đ'),
        citation('Phụ kiện Chilux Peace Natural', 'Giá 100.000đ'),
        citation('Combo Chilux Peace Natural', 'Giá 3.000.000đ'),
        citation('Cho thuê Chilux Peace Natural', 'Giá 200.000đ'),
      ],
      query,
      8,
    );
    expect(result.references).toEqual([]);
    expect(result.rejected).toMatchObject({
      WRONG_MODEL: 2,
      ACCESSORY: 1,
      COMBO: 1,
    });
  });
  it('never repairs a conflicting model from a convenient heading or assistant fields', () => {
    expect(
      referencesFromSearchAnnotations(
        [
          citation(
            'Chilux Peace Pro',
            '# Chilux Peace Natural\nGiá 2.590.000đ',
          ),
        ],
        query,
        5,
      ).references,
    ).toEqual([]);
    expect(
      referencesFromSearchAnnotations(
        [
          {
            type: 'url_citation',
            url_citation: {
              title: input.name,
              url,
              price: 2590000,
              content: { text: 'Giá 2.590.000đ' },
            },
          },
        ],
        query,
        5,
      ),
    ).toMatchObject({ references: [], rejected: { INVALID_SNIPPET: 1 } });
  });
});

describe('one bounded verification, configurable candidates and safe diagnostics', () => {
  it.each([5, 8])(
    'verifies one NEW retail reference from %s recorded candidates using mocked networks',
    async (max) => {
      const fetcher = vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify(envelope())));
      vi.stubGlobal('fetch', fetcher);
      const result = await new OpenRouterWebSearchMarketProvider(
        settings({ EXTERNAL_MARKET_MAX_RESULTS: max }),
      ).findComparableProducts(query);
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        price: 2590000,
        originalPrice: 3980000,
        condition: 'NEW',
        sourceUrl: url,
      });
      expect(fetcher).toHaveBeenCalledOnce();
      expect(verifyOfficialRetail).toHaveBeenCalledOnce();
      const request = JSON.parse(
        fetcher.mock.calls[0][1].body as string,
      ) as Record<string, unknown>;
      expect(request).toMatchObject({
        model: 'qwen/qwen3.6-35b-a3b',
        max_tool_calls: 1,
        tools: [
          {
            parameters: {
              max_results: max,
              max_total_results: max,
              max_uses: 1,
            },
          },
        ],
      });
    },
  );
  it('keeps rejects when source verification fails or is disabled', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockImplementation(() =>
          Promise.resolve(new Response(JSON.stringify(envelope()))),
        ),
    );
    vi.mocked(verifyOfficialRetail).mockResolvedValue({
      detail: 'SOURCE_TIMEOUT',
    });
    expect(
      await new OpenRouterWebSearchMarketProvider(
        settings(),
      ).findComparableProducts(query),
    ).toEqual([]);
    expect(verifyOfficialRetail).toHaveBeenCalledOnce();
    vi.mocked(verifyOfficialRetail).mockClear();
    expect(
      await new OpenRouterWebSearchMarketProvider(
        settings({ MARKET_SOURCE_VERIFICATION_ENABLED: false }),
      ).findComparableProducts(query),
    ).toEqual([]);
    expect(verifyOfficialRetail).not.toHaveBeenCalled();
  });
  it('does not fetch an unsafe original URL after diagnostic query redaction', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify(
              envelope([
                citation(
                  input.name,
                  'Giá 2.000.000đ – 3.000.000đ',
                  `${url}?redirect=http://localhost`,
                ),
              ]),
            ),
          ),
        ),
    );
    expect(
      await new OpenRouterWebSearchMarketProvider(
        settings(),
      ).findComparableProducts(query),
    ).toEqual([]);
    expect(verifyOfficialRetail).not.toHaveBeenCalled();
  });
  it.each([
    ['production', true, false],
    ['development', false, false],
    ['development', true, true],
  ] as const)(
    'candidate logging requires development and explicit opt-in (%s/%s)',
    async (environment, enabled, expected) => {
      const debug = vi
        .spyOn(Logger.prototype, 'debug')
        .mockImplementation(() => {});
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(new Response(JSON.stringify(envelope()))),
      );
      await new OpenRouterWebSearchMarketProvider(
        settings({ NODE_ENV: environment, MARKET_SEARCH_DEBUG: enabled }),
      ).findComparableProducts(query);
      if (expected)
        expect(debug).toHaveBeenCalledWith(
          expect.objectContaining({
            event: 'market_search_candidate',
            rank: 1,
            verification: expect.objectContaining({ price: 2590000 }),
            classification: 'NEW',
          }),
        );
      else expect(debug).not.toHaveBeenCalled();
      expect(JSON.stringify(debug.mock.calls)).not.toContain('test-only');
    },
  );
  it('redacts contact information, keys, queries and credentials', () => {
    const text =
      'Giá 4.500.000đ\nLiên hệ: Người bán, địa chỉ riêng\n0901234567 seller@example.com Bearer secret-token sk-or-secret api_key=secret https://shop.example/?token=private';
    const safe = safeMarketExcerpt(text);
    expect(safe).toContain('4.500.000đ');
    expect(safe).not.toMatch(
      /0901234567|seller@|secret|Người bán|địa chỉ riêng|token=private/,
    );
    expect(safeMarketSourceUrl(`${url}?token=private#contact`)).toBe(url);
    expect(
      safeMarketSourceUrl('https://user:secret@chilux.vn/san-pham/a'),
    ).toBeUndefined();
  });
});

describe('recorded search through cache and baseline (mock DB and networks)', () => {
  function setup(verify = true) {
    let record: { results: unknown; expiresAt: Date } | null = null;
    const table = {
      findUnique: vi.fn(async () => record),
      upsert: vi.fn(
        async (args: { create: { results: unknown; expiresAt: Date } }) => {
          record = args.create;
        },
      ),
    };
    const db = {
      externalMarketCache: table,
      category: {
        findFirst: vi.fn().mockResolvedValue({ name: query.category }),
      },
    } as unknown as PrismaService;
    const config = settings({ MARKET_SOURCE_VERIFICATION_ENABLED: verify });
    const cache = new ExternalMarketCacheService(db, config);
    const own = {
      references: vi
        .fn()
        .mockResolvedValue({ ...marketStatistics([]), matchLevel: null }),
    };
    const market = new MarketReferenceService(
      own,
      new OpenRouterWebSearchMarketProvider(config),
      config,
      cache,
    );
    const ai = { analyzePricing: vi.fn() };
    const pricing = new PricingSuggestionService(
      db,
      market,
      new PricingBaselineService(),
      ai,
      config,
    );
    const fetcher = vi
      .fn()
      .mockImplementation(() =>
        Promise.resolve(new Response(JSON.stringify(envelope()))),
      );
    vi.stubGlobal('fetch', fetcher);
    return {
      table,
      cache,
      market,
      pricing,
      ai,
      fetcher,
      expire: () => {
        if (record) record.expiresAt = new Date(0);
      },
    };
  }
  it('uses a single retail reference at LOW confidence, keeps NEW apart from USED and caches for six hours', async () => {
    const f = setup();
    const started = Date.now();
    const reference = await f.market.references(input, query.category);
    expect(reference.summary?.external.conditionStatistics).toMatchObject({
      NEW: { similarListingCount: 1 },
      USED: { similarListingCount: 0 },
    });
    expect(reference.summary?.external.retailMedian).toBe(2590000);
    expect(await f.pricing.suggest(input)).toMatchObject({
      source: 'BASELINE',
      confidence: 'LOW',
      marketSearchAttempted: false,
      marketSources: { internalCount: 0, externalCount: 1 },
    });
    expect(f.ai.analyzePricing).not.toHaveBeenCalled();
    expect(f.fetcher).toHaveBeenCalledOnce();
    expect(verifyOfficialRetail).toHaveBeenCalledOnce();
    expect(
      f.table.upsert.mock.calls[0][0].create.expiresAt.getTime(),
    ).toBeGreaterThanOrEqual(started + 360 * 60000);
    expect(
      await f.cache.get(
        externalMarketCacheKey(query, input.categoryId),
        'openrouter_web_search',
        query,
      ),
    ).toMatchObject({ hit: true, negative: false });
    f.expire();
    await f.pricing.suggest(input);
    expect(f.fetcher).toHaveBeenCalledTimes(2);
  });
  it('negative cache suppresses background searches for at most five minutes without representing usable price data', async () => {
    const logs = vi.mocked(vi.spyOn(Logger.prototype, 'log'));
    const f = setup(false);
    const started = Date.now();
    expect(await f.pricing.suggest(input)).toMatchObject({
      source: 'BASELINE',
      confidence: 'LOW',
      marketSources: { externalCount: 0 },
    });
    expect(f.table.upsert.mock.calls[0][0].create).toMatchObject({
      results: [],
    });
    const expiry = f.table.upsert.mock.calls[0][0].create.expiresAt.getTime();
    expect(expiry).toBeGreaterThanOrEqual(started + 5 * 60000);
    expect(expiry).toBeLessThanOrEqual(Date.now() + 5 * 60000);
    expect(
      await f.cache.get(
        externalMarketCacheKey(query, input.categoryId),
        'openrouter_web_search',
        query,
      ),
    ).toMatchObject({ hit: true, negative: true, results: [] });
    expect(
      await f.pricing.suggest({ ...input, originalPrice: undefined }),
    ).toMatchObject({
      status: 'INSUFFICIENT_DATA',
      marketSources: { externalCount: 0 },
    });
    expect(logs).toHaveBeenCalledWith(
      expect.objectContaining({
        cacheHit: true,
        negativeCacheHit: true,
        marketDataAvailable: false,
        externalSearchTriggered: false,
      }),
    );
    expect(f.fetcher).toHaveBeenCalledOnce();
    expect(f.ai.analyzePricing).not.toHaveBeenCalled();
    expect(verifyOfficialRetail).not.toHaveBeenCalled();
    f.expire();
    await f.pricing.suggest(input);
    expect(f.fetcher).toHaveBeenCalledTimes(2);
  });
});
