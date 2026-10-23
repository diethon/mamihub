import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../database/prisma.service.js';
import { ExternalMarketCacheService, externalMarketCacheKey, readCachedExternalReferences } from './external-market-cache.service.js';
import { buildMarketSearchQuery } from './external-market.validation.js';
import { MarketReferenceService, marketStatistics } from './market-reference.service.js';
import type { ComparableListing, ExternalPriceReference } from './pricing.types.js';
import type { PricingSuggestionDto } from './pricing.dto.js';
import { PricingBaselineService } from './pricing-baseline.service.js';

const input = { listingType: 'SALE', name: 'Ghế ăn IKEA ANTILOP', categoryId: 'chairs', brand: ' IKEA ', model: 'Antilop', condition: 'GOOD', usageDuration: 'SIX_TO_TWELVE_MONTHS', originalPrice: 690000, sellerPrice: 500000, hasDefects: false } satisfies PricingSuggestionDto;
const query = buildMarketSearchQuery(input, 'Ghế ăn');
const row: ExternalPriceReference = { title: 'Ghế ăn IKEA ANTILOP', price: 420000, currency: 'VND', condition: 'GOOD', brand: 'IKEA', model: 'ANTILOP', source: 'Authorized API', sourceUrl: 'https://commerce.example/antilop', capturedAt: '2026-10-01T00:00:00.000Z' };
const key = externalMarketCacheKey(query, input.categoryId);
function fixture(options: Record<string, unknown> = {}) {
  const table = { findUnique: vi.fn().mockResolvedValue(null), upsert: vi.fn().mockResolvedValue({}), update: vi.fn().mockResolvedValue({}), updateMany: vi.fn().mockResolvedValue({count:1}) };
  const config = new ConfigService({ EXTERNAL_MARKET_ENABLED: true, EXTERNAL_MARKET_PROVIDER: 'http_json', ...options });
  const cache = new ExternalMarketCacheService({ externalMarketCache: table } as unknown as PrismaService, config);
  const comparable: ComparableListing = { name: input.name, brand: 'IKEA', model: 'ANTILOP', categoryId: input.categoryId, price: 410000, condition: 'GOOD', usageDuration: 'SIX_TO_TWELVE_MONTHS', hasDefects: false };
  const own = { references: vi.fn().mockResolvedValue({ ...marketStatistics([comparable, comparable]), matchLevel: 'BRAND_MODEL' }) };
  const outside = { findComparableProducts: vi.fn().mockResolvedValue([row]) };
  return { table, cache, own, outside, service: new MarketReferenceService(own, outside, config, cache) };
}
describe('normalized provider-aware cache keys', () => {
  it('shares identity across sellers, pricing, condition, defects and usage', () => {
    const anotherSeller = { ...input, name: 'Một ghế ăn IKEA Antilop', sellerPrice: 600000, originalPrice: 790000, condition: 'USED', usageDuration: 'OVER_TWO_YEARS', hasDefects: true };
    expect(externalMarketCacheKey(buildMarketSearchQuery(anotherSeller, 'Ghế ăn'), input.categoryId)).toBe(key);
    expect(key).not.toContain('500000');
    expect(key).not.toContain('690000');
    expect(key).not.toContain('GOOD');
  });
  it('normalizes casing, whitespace, accents and punctuation; separates different models/categories', () => {
    expect(externalMarketCacheKey({ ...query, brand: '  ＩＫＥＡ ', model: ' ANTILOP  ' }, 'CHAIRS')).toBe(key);
    expect(externalMarketCacheKey({ ...query, model: 'Mimzy' }, input.categoryId)).not.toBe(key);
    expect(externalMarketCacheKey(query, 'other-category')).not.toBe(key);
    expect(externalMarketCacheKey({ ...query, brand: null, model: null, title: ' Ghế   Ăn! ' }, 'Ghế-ăn')).toBe(externalMarketCacheKey({ ...query, brand: null, model: null, title: 'ghe an' }, 'ghe an'));
  });
  it('uses brand/title/category without a model and title/category without brand', () => {
    expect(externalMarketCacheKey({ ...query, model: null }, 'chairs')).toBe('v3|brand-title|ikea|ghe an ikea antilop|chairs');
    expect(externalMarketCacheKey({ ...query, brand: null }, 'chairs')).toBe('v3|title|ghe an ikea antilop|chairs');
  });
});
describe('PostgreSQL cache read/write boundary', () => {
  it('limits empty, product-only and unknown-condition entries to five minutes and ages out old weak entries', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-07T10:00:00.000Z'));
    const f = fixture();
    for (const references of [[], [{ ...row, condition: 'UNKNOWN' as const }]]) {
      await f.cache.set(key, 'http_json', query, references);
      expect(f.table.upsert.mock.lastCall?.[0].create.expiresAt).toEqual(new Date('2026-10-07T10:05:00.000Z'));
    }
    await f.cache.set(key, 'http_json', query, [], [{ title: row.title, price: null, condition: 'UNKNOWN', sourceUrl: 'https://commerce.example/antilop' }]);
    expect(f.table.upsert.mock.lastCall?.[0].create.expiresAt).toEqual(new Date('2026-10-07T10:05:00.000Z'));
    f.table.findUnique.mockResolvedValue({ results: [], updatedAt: new Date('2026-10-07T09:54:00.000Z'), expiresAt: new Date('2026-10-07T10:40:00.000Z') });
    expect(await f.cache.get(key, 'http_json', query)).toMatchObject({ hit: false, expired: true });
  });
  afterEach(() => vi.useRealTimers());
  it('validates JSON without a blind cast and accepts a successful empty cache', () => {
    expect(readCachedExternalReferences([row], query)).toHaveLength(1);
    expect(readCachedExternalReferences([], query)).toEqual([]);
    for (const data of [{}, null, [{ ...row, price: 0 }], [row, row], [{ ...row, capturedAt: undefined }], [{ ...row, recommendedPrice: 430000 }], [{ ...row, title: 'Xe đẩy Joie Mimzy', brand: 'Joie', model: 'Mimzy' }]]) {
      expect(readCachedExternalReferences(data, query)).toBeNull();
    }
    for (const optionalField of [{ originalPrice: '690000' }, { originalPrice: -1 }, { brand: 42 }, { hasDefects: null }, { condition: null }]) {
      expect(readCachedExternalReferences([{ ...row, ...optionalField }], query)).toBeNull();
    }
  });
  it('stores only whitelisted references with configured/default TTL and atomic unique-key upsert', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-07T10:00:00.000Z'));
    const f = fixture();
    const decorated = { ...row, apiKey: 'never-store', userId: 'private', html: '<html>raw page</html>', recommendedPrice: 430000 };
    expect(await f.cache.set(key, 'http_json', query, [decorated])).toBe(true);
    const call = f.table.upsert.mock.calls[0][0];
    expect(call).toMatchObject({ where: { cacheKey_provider: { cacheKey: key, provider: 'http_json' } }, create: { expiresAt: new Date('2026-10-07T16:00:00.000Z'), results: [row] } });
    expect(JSON.stringify(call)).not.toContain('never-store');
    expect(call.create.results[0]).not.toHaveProperty('userId');
    expect(call.create.results[0]).not.toHaveProperty('recommendedPrice');
    const custom = fixture({ EXTERNAL_MARKET_SINGLE_CACHE_TTL_MINUTES: 30 });
    await custom.cache.set(key, 'http_json', query, [row]);
    expect(custom.table.upsert.mock.calls[0][0].create.expiresAt).toEqual(new Date('2026-10-07T10:30:00.000Z'));
  });
  it('treats storage errors as misses and failed writes as best-effort without breaking pricing', async () => {
    const f = fixture();
    f.table.findUnique.mockRejectedValue(new Error('database unavailable'));
    f.table.upsert.mockRejectedValue(new Error('write failed'));
    expect(await f.cache.get(key, 'http_json', query)).toMatchObject({ hit: false, storageAvailable: false });
    expect(await f.cache.set(key, 'http_json', query, [row])).toBe(false);
    expect((await f.service.references(input, 'Ghế ăn')).summary?.external.statistics.similarListingCount).toBe(1);
  });
  it('handles a unique-key race with a single update and expires only the requested namespace', async () => {
    const f = fixture();
    f.table.upsert.mockRejectedValueOnce(new Prisma.PrismaClientKnownRequestError('unique collision', {code:'P2002', clientVersion:'test'}));
    expect(await f.cache.set(key, 'http_json', query, [row])).toBe(true);
    expect(f.table.update).toHaveBeenCalledWith(expect.objectContaining({ where: { cacheKey_provider: { cacheKey: key, provider: 'http_json' } } }));
    await f.cache.invalidate(key, 'http_json');
    expect(f.table.updateMany).toHaveBeenCalledWith({ where: { cacheKey: key, provider: 'http_json' }, data: { expiresAt: new Date(0) } });
  });
});
describe('market cache hit/miss pricing flow', () => {
  it('an explicit refresh recovers a cached empty result and replaces it with newly found prices', async () => {
    const f = fixture();
    f.own.references.mockResolvedValue({ ...marketStatistics([]), matchLevel: null });
    f.outside.findComparableProducts.mockResolvedValueOnce([]).mockResolvedValue([row]);
    f.table.upsert.mockImplementation(async args => { f.table.findUnique.mockResolvedValue(args.create); return {}; });
    expect((await f.service.references(input, 'Ghế ăn')).statistics.similarListingCount).toBe(0);
    expect((await f.service.references(input, 'Ghế ăn')).statistics.similarListingCount).toBe(0);
    expect(f.outside.findComparableProducts).toHaveBeenCalledTimes(1);
    f.table.findUnique.mockClear();
    expect((await f.service.references({ ...input, refreshMarket: true }, 'Ghế ăn')).statistics.similarListingCount).toBe(1);
    expect(f.table.findUnique).not.toHaveBeenCalled();
    expect(f.outside.findComparableProducts).toHaveBeenCalledTimes(2);
    expect((await f.service.references(input, 'Ghế ăn')).statistics.similarListingCount).toBe(1);
    expect(f.outside.findComparableProducts).toHaveBeenCalledTimes(2);
    f.table.upsert.mockClear();
    f.outside.findComparableProducts.mockRejectedValue(new DOMException('deadline', 'TimeoutError'));
    expect((await f.service.references({ ...input, refreshMarket: true }, 'Ghế ăn')).marketSearchFailureReason).toBe('TIMEOUT');
    expect(f.table.upsert).not.toHaveBeenCalled();
  });
  it('keeps product-only matches on both fresh search and cache hit without calling them usable prices', async () => {
    const f = fixture();
    f.own.references.mockResolvedValue({ ...marketStatistics([]), matchLevel: null });
    const products = [{ title: row.title, price: null, condition: 'UNKNOWN' as const, sourceUrl: 'https://commerce.example/antilop' }];
    const search = vi.fn().mockResolvedValue({ references: [], matchedProducts: products });
    Object.assign(f.outside, { searchProducts: search });
    f.table.upsert.mockImplementation(async args => {
      f.table.findUnique.mockResolvedValue(args.create);
      return {};
    });
    const first = await f.service.references(input, 'Ghế ăn');
    const second = await f.service.references(input, 'Ghế ăn');
    expect(first.matchedProducts).toEqual(products);
    expect(second.matchedProducts).toEqual(products);
    expect(first.statistics.similarListingCount).toBe(0);
    expect(second.statistics.similarListingCount).toBe(0);
    expect(search).toHaveBeenCalledTimes(1);
    expect(f.outside.findComparableProducts).not.toHaveBeenCalled();
    expect(f.table.upsert.mock.calls[0][0].create.cacheKey).toContain('|products:v1');
  });
  it('uses a valid PostgreSQL cache without calling search or rewriting TTL', async () => {
    const f = fixture();
    f.table.findUnique.mockResolvedValue({ results: [row], expiresAt: new Date(Date.now() + 60000) });
    expect((await f.service.references(input, 'Ghế ăn')).summary?.external.statistics.similarListingCount).toBe(1);
    expect(f.outside.findComparableProducts).not.toHaveBeenCalled();
    expect(f.table.upsert).not.toHaveBeenCalled();
  });
  it('on cache miss calls the provider and stores filtered normalized results', async () => {
    const f = fixture();
    await f.service.references(input, 'Ghế ăn');
    expect(f.outside.findComparableProducts).toHaveBeenCalledOnce();
    expect(f.table.upsert.mock.calls[0][0].create.results).toEqual([row]);
  });
  it.each([0, -1000])('refreshes expiry <= now (%s)', async offset => {
    const f = fixture();
    f.table.findUnique.mockResolvedValue({ results: [row], expiresAt: new Date(Date.now() + offset) });
    await f.service.references(input, 'Ghế ăn');
    expect(f.outside.findComparableProducts).toHaveBeenCalledOnce();
    expect(f.table.upsert).toHaveBeenCalledOnce();
  });
  it('refreshes corrupted JSON rather than allowing malformed cache data to break pricing', async () => {
    const f = fixture();
    f.table.findUnique.mockResolvedValue({ results: { recommendedPrice: 430000 }, expiresAt: new Date(Date.now() + 60000) });
    await f.service.references(input, 'Ghế ăn');
    expect(f.outside.findComparableProducts).toHaveBeenCalledOnce();
    expect(f.table.upsert).toHaveBeenCalledOnce();
  });
  it('does not consult the cache or search when internal data is sufficient', async () => {
    const f = fixture();
    const summary = marketStatistics(Array.from({length:5}, () => ({ name: input.name, brand: 'IKEA', model: 'ANTILOP', categoryId: input.categoryId, price: 410000, condition: input.condition, usageDuration: input.usageDuration, hasDefects: false })));
    f.own.references.mockResolvedValue({ ...summary, matchLevel: 'BRAND_MODEL' });
    await f.service.references(input, 'Ghế ăn');
    expect(f.table.findUnique).not.toHaveBeenCalled();
    expect(f.outside.findComparableProducts).not.toHaveBeenCalled();
  });
  it('provider changes use another cache namespace; external failure never overwrites an expired cache', async () => {
    const f = fixture({ EXTERNAL_MARKET_PROVIDER: 'future_provider' });
    f.table.findUnique.mockResolvedValue({ results: [row], expiresAt: new Date(0) });
    f.outside.findComparableProducts.mockRejectedValue(new Error('429'));
    const reference = await f.service.references(input, 'Ghế ăn');
    expect(f.table.findUnique).toHaveBeenCalledWith(expect.objectContaining({where:{cacheKey_provider:{cacheKey:key,provider:'future_provider'}}}));
    expect(reference.statistics.similarListingCount).toBe(2);
    expect(reference.summary?.external.statistics.similarListingCount).toBe(0);
    expect(f.table.upsert).not.toHaveBeenCalled();
  });
  it('logs no applied TTL or cache write when search times out', async () => {
    const logs = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    try {
      const f = fixture();
      f.outside.findComparableProducts.mockRejectedValue(new DOMException('deadline', 'TimeoutError'));
      await f.service.references(input, 'Ghế ăn');
      expect(f.table.upsert).not.toHaveBeenCalled();
      expect(logs).toHaveBeenCalledWith(expect.objectContaining({ failureReason: 'TIMEOUT', success: false, ttlMinutes: null, cacheWriteAttempted: false, cacheWriteSucceeded: null, negativeCacheHit: false }));
    } finally { logs.mockRestore(); }
  });
  it('cache-backed seller requests still calculate different seller-specific baselines', async () => {
    const f = fixture();
    f.table.findUnique.mockResolvedValue({ results: [row], expiresAt: new Date(Date.now() + 60000) });
    const first = await f.service.references(input, 'Ghế ăn');
    const otherInput = { ...input, sellerPrice: 600000, usageDuration: 'OVER_TWO_YEARS' } satisfies PricingSuggestionDto;
    const second = await f.service.references(otherInput, 'Ghế ăn');
    const baseline = new PricingBaselineService();
    expect(baseline.calculate(input, first)?.recommendedPrice).not.toBe(baseline.calculate(otherInput, second)?.recommendedPrice);
    expect(f.table.findUnique.mock.calls[0][0].where).toEqual(f.table.findUnique.mock.calls[1][0].where);
    expect(f.outside.findComparableProducts).not.toHaveBeenCalled();
  });
});
