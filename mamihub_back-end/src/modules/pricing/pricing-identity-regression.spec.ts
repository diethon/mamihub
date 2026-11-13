import { ConfigService } from '@nestjs/config';
import type { PrismaService } from '../../database/prisma.service.js';
import { buildMarketSearchQuery, externalReferenceMatches, normalizeExternalReferences } from './external-market.validation.js';
import { PricingBaselineService } from './pricing-baseline.service.js';
import { prepareMarketReference } from './market-evidence.js';
import { pricingNarrative, ORIGINAL_PRICE_CONFLICT_WARNING } from './pricing-explanation.js';
import { SimilarListingService } from './similar-listing.service.js';
import type { PricingSuggestionDto } from './pricing.dto.js';
import type { ComparableListing } from './pricing.types.js';
import { PricingSuggestionService } from './pricing-suggestion.service.js';
import type { MarketReferenceService } from './market-reference.service.js';

const input = { listingType: 'SALE', name: 'Máy hút sữa Spectra S1', brand: 'Spectra', model: 'S1', categoryId: 'pumps',
  condition: 'GOOD', usageDuration: 'SIX_TO_TWELVE_MONTHS', hasDefects: false, sellerPrice: 2000000 } satisfies PricingSuggestionDto;
const query = buildMarketSearchQuery(input, 'Thiết bị cho mẹ');
const row = (name = input.name, price = 2000000): ComparableListing => ({ name, brand: input.brand, model: input.model,
  categoryId: input.categoryId, condition: 'GOOD', usageDuration: input.usageDuration, hasDefects: false, price });

describe('identity and pricing regression cases from review', () => {
  it.each(['Van máy hút sữa Spectra S1', 'Van Spectra S1', 'Phễu máy hút sữa Spectra S1', 'Phễu hút sữa Spectra S1',
    'Ống hút sữa Spectra S1', 'Pump valve Spectra S1', 'Pump flange Spectra S1', 'Động cơ máy hút sữa Spectra S1'])('excludes accessory %s from whole-product pricing', title => {
    expect(externalReferenceMatches({ title }, query)).toBe(false);
    expect(normalizeExternalReferences([{ title, price: 45000, currency: 'VND', source: 'Fixture', condition: 'NEW' }], query)).toEqual([]);
  });
  it('excludes a kettle base sold alone even when brand and model match', () => {
    const warmer = buildMarketSearchQuery({ name: 'Máy hâm sữa Moaz Bébé MB-002', brand: 'Moaz Bébé', model: 'MB-002' }, 'Thiết bị cho bé');
    expect(externalReferenceMatches({ title: 'Đế bình điện Moaz Bébé MB-002 Trắng' }, warmer)).toBe(false);
    expect(externalReferenceMatches({ title: 'Máy hâm sữa Moaz Bébé MB-002 có đế bình' }, warmer)).toBe(true);
  });
  it('keeps a whole bottle whose title mentions its teat size, but not a replacement teat', () => {
    const bottle = buildMarketSearchQuery({ name: 'Bình sữa Hegen PPSU 240ml', brand: 'Hegen' }, 'Đồ sơ sinh');
    expect(externalReferenceMatches({ title: 'Bình sữa Hegen PPSU 240ml núm ti size M từ 3 - 6 tháng' }, bottle)).toBe(true);
    expect(externalReferenceMatches({ title: 'Bình sữa Hegen PPSU 240ml núm ti thay thế' }, bottle)).toBe(false);
    expect(externalReferenceMatches({ title: 'Núm ti bình sữa Hegen PPSU 240ml' }, bottle)).toBe(false);
  });
  it('separates bottle teats from bottles but still prices the requested accessory', () => {
    const bottle = buildMarketSearchQuery({ name: 'Bình sữa Philips Avent 260ml', brand: 'Philips', model: 'Avent' }, 'Bình sữa');
    expect(externalReferenceMatches({ title: 'Núm ty bình sữa Philips Avent 260ml' }, bottle)).toBe(false);
    const valve = buildMarketSearchQuery({ ...input, name: 'Van máy hút sữa Spectra S1' }, 'Phụ kiện');
    expect(externalReferenceMatches({ title: valve.title }, valve)).toBe(true);
    expect(externalReferenceMatches({ title: input.name }, valve)).toBe(false);
    expect(externalReferenceMatches({ title: 'Phễu máy hút sữa Spectra S1' }, valve)).toBe(false);
  });
  it('retains full products mentioning included accessories', () => {
    expect(externalReferenceMatches({ title: 'Máy hút sữa Spectra S1 đầy đủ phụ kiện' }, query)).toBe(true);
    expect(externalReferenceMatches({ title: 'Máy hút sữa Spectra S1 kèm phễu hút sữa' }, query)).toBe(true);
  });
  it.each([
    ['Ghế rung cho bé Joie Dreamer', 'Ghế rung cho bé Joie Serina'],
    ['Ghe rung cho be Joie Dreamer', 'Ghe rung cho be Joie Serina'],
    ['Ghế ăn IKEA ANTILOP', 'Ghế ăn IKEA LANGUR'],
    ['Xe đẩy Zaracos Coron', 'Xe đẩy Zaracos Oral'],
  ])('requires the distinctive identity of %s even without brand/model metadata', (name, wrong) => {
    const unknown = buildMarketSearchQuery({ name }, '');
    expect(externalReferenceMatches({ title: wrong }, unknown)).toBe(false);
    expect(externalReferenceMatches({ title: name }, unknown)).toBe(true);
  });
  it('matches joined brand names and models written without a one-letter prefix', () => {
    const warmer = buildMarketSearchQuery({ name: 'Máy hâm sữa Fatz Baby FB3003SL', brand: 'Fatz Baby', model: 'FB3003SL' }, '');
    expect(externalReferenceMatches({ title: 'Máy hâm sữa Fatzbaby FB3003SL 3 chức năng' }, warmer)).toBe(true);
    const seat = buildMarketSearchQuery({ name: 'Ghế ngồi ô tô Joie i-Spin 360', brand: 'Joie', model: 'i-Spin 360' }, '');
    expect(externalReferenceMatches({ title: 'Ghế ô tô trẻ em Joie Spin 360 Xanh đậm' }, seat)).toBe(true);
    expect(externalReferenceMatches({ title: 'Ghế ô tô trẻ em Joie Every Stage' }, seat)).toBe(false);
    expect(externalReferenceMatches({ title: 'Ghế ô tô Joie i-Spin 360 Max' }, seat)).toBe(false);
  });
  it('tolerates one differing descriptive word but not a different named variant', () => {
    const scooter = buildMarketSearchQuery({ name: 'Xe trượt scooter 3 bánh phát sáng' }, '');
    expect(externalReferenceMatches({ title: 'Xe trượt scooter cho bé BBT Global bánh sáng KM982', brand: 'BBT Global', model: 'BBT Global' }, scooter)).toBe(true);
    const branded = buildMarketSearchQuery({ name: 'Xe trượt scooter cho bé phát sáng', brand: 'BBT Global' }, '');
    expect(externalReferenceMatches({ title: 'Xe trượt scooter cho bé BBT Global bánh sáng KM982', brand: 'BBT Global', model: 'BBT Global' }, branded)).toBe(true);
    const luxe = buildMarketSearchQuery({ name: 'Ghế rung Joie Dreamer Luxe' }, '');
    expect(externalReferenceMatches({ title: 'Ghế rung Joie Serina Luxe' }, luxe)).toBe(false);
  });
  it('checks identity before choosing the strongest internal matching tier', async () => {
    const db = { $queryRaw: vi.fn().mockResolvedValue([
      { ...row('Van máy hút sữa Spectra S1', 45000), level: 1 },
      { ...row(), brand: null, model: null, level: 3 },
    ]) };
    const service = new SimilarListingService(db as unknown as PrismaService, new ConfigService({ DATABASE_URL: 'postgresql://fixture:fixture@localhost/fixture' }));
    const found = await service.find(input);
    expect(found.matchLevel).toBe('TITLE_CATEGORY');
    expect(found.listings.map(item => item.name)).toEqual([input.name]);
  });
  it('does not let an incorrect original price cap independent market prices', () => {
    const market = prepareMarketReference(input, [row(), row(input.name, 2100000), row(input.name, 1900000)], 'BRAND_MODEL');
    const declared = { ...input, originalPrice: 100000 };
    const baseline = new PricingBaselineService().calculate(declared, market)!;
    expect(baseline.recommendedPrice).toBe(2000000);
    expect(baseline.minPrice).toBeGreaterThan(100000);
    expect(pricingNarrative(declared, market, 'LOW', 'FAIR', 0).warnings).toContain(ORIGINAL_PRICE_CONFLICT_WARNING);
  });
  it('returns insufficient data after rejecting accessory-only sources instead of inventing a whole-product price', async () => {
    const listings = normalizeExternalReferences([{ title: 'Van máy hút sữa Spectra S1', price: 45000, currency: 'VND', source: 'Fixture', condition: 'NEW' }], query);
    const market = prepareMarketReference(input, listings.map(item => row(item.title, item.price)), 'BRAND_MODEL');
    const db = { category: { findFirst: vi.fn().mockResolvedValue({ name: 'Thiết bị cho mẹ' }) } };
    const ai = { analyzePricing: vi.fn() };
    const service = new PricingSuggestionService(db as unknown as PrismaService, { references: async () => market } as unknown as MarketReferenceService, new PricingBaselineService(), ai, new ConfigService({ AI_PRICING_ENABLED: false }));
    expect(await service.suggest(input)).toMatchObject({ status: 'INSUFFICIENT_DATA', similarListingCount: 0 });
    expect(ai.analyzePricing).not.toHaveBeenCalled();
  });
  it('exposes only matching selected source prices with safe public HTTPS links', async () => {
    const prepared = prepareMarketReference(input, [row()], 'BRAND_MODEL');
    const external = { ...prepared, strongMatchCount: 1, references: [
      { title: input.name, price: 2000000, currency: 'VND' as const, source: 'shop.example', sourceUrl: 'https://shop.example/item?utm_source=test', condition: 'GOOD' as const, usageDuration: input.usageDuration, capturedAt: new Date().toISOString() },
      { title: input.name, price: 2000000, currency: 'VND' as const, source: 'localhost', sourceUrl: 'https://127.0.0.1/private', condition: 'GOOD' as const, usageDuration: input.usageDuration, capturedAt: new Date().toISOString() },
      { title: input.name, price: 45000, currency: 'VND' as const, source: 'outlier.example', sourceUrl: 'https://outlier.example/item', condition: 'GOOD' as const, capturedAt: new Date().toISOString() },
    ] };
    const empty = prepareMarketReference(input, [], null);
    const market = { ...prepared, summary: { internal: empty, external, combined: prepared.statistics } };
    const db = { category: { findFirst: vi.fn().mockResolvedValue({ name: 'Thiết bị cho mẹ' }) } };
    const service = new PricingSuggestionService(db as unknown as PrismaService, { references: async () => market } as unknown as MarketReferenceService, new PricingBaselineService(), { analyzePricing: vi.fn() }, new ConfigService({ AI_PRICING_ENABLED: false }));
    expect((await service.suggest(input)).referenceProducts).toEqual([{ title: input.name, price: 2000000, condition: 'GOOD', sourceUrl: 'https://shop.example/item' }]);
  });
});
