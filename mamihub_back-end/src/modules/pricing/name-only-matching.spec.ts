import { ConfigService } from '@nestjs/config';
import { buildMarketSearchQuery, externalReferenceMatches, normalizeExternalReferences } from './external-market.validation.js';
import { PricingSuggestionService } from './pricing-suggestion.service.js';
import { PricingBaselineService } from './pricing-baseline.service.js';
import { prepareMarketReference } from './market-evidence.js';
import type { PrismaService } from '../../database/prisma.service.js';
import type { MarketReferenceService } from './market-reference.service.js';
import type { PricingSuggestionDto } from './pricing.dto.js';
import { externalMarketCacheKey } from './external-market-cache.service.js';

const name = 'Xe Ô Tô Điện Trẻ Em XGD-2023 Kèm Điều Khiển Từ Xa';
const query = buildMarketSearchQuery({ name }, 'Đồ chơi');

describe('name-only product identification', () => {
  it.each(['XGD-2023', 'XGD2023', 'XGD 2023', 'xgd 2023'])('recognizes an unambiguous %s code without inventing a maker', code => {
    const identity = buildMarketSearchQuery({ name: name.replace('XGD-2023', code) }, 'Đồ chơi');
    expect(identity.brand).toBeNull();
    expect(identity.model?.replace(/-/gu, '')).toBe('xgd2023');
    expect(externalReferenceMatches({ title: 'Xe Ô Tô Điện Trẻ Em Mec XGD-2023 - 4 Bánh, 2 Động ...' }, identity)).toBe(true);
    expect(externalReferenceMatches({ title: `Xe ô tô điện trẻ em ${code}` }, query)).toBe(true);
  });
  it('preserves explicitly supplied model metadata and avoids ambiguous inference', () => {
    expect(buildMarketSearchQuery({ name, model: 'XGD-2024' }, '').model).toBe('xgd-2024');
    expect(buildMarketSearchQuery({ name: `${name} hoặc XGD-2024` }, '').model).toBeNull();
    expect(buildMarketSearchQuery({ name: 'Xe ô tô điện trẻ em dùng 12 tháng, tải 30kg, bảo hành 2023' }, '').model).toBeNull();
    expect(externalMarketCacheKey(query)).not.toBe(externalMarketCacheKey({ ...query, model: null }));
  });
  it.each(['XGD-2023', 'XGD2023', 'XGD 2023'])('repairs %s entered as both maker and model and avoids the old negative-cache key', code => {
    const repaired = buildMarketSearchQuery({ name, brand: code, model: code }, 'Đồ chơi');
    expect(repaired).toMatchObject({ brand: null, model: 'xgd-2023' });
    expect(externalReferenceMatches({ title: 'Xe ô tô điện trẻ em Mec XGD-2023 - 4 Bánh, 2 Động ...' }, repaired)).toBe(true);
    expect(externalMarketCacheKey(repaired, 'category-do-choi')).not.toBe('v3|brand-model|xgd 2023|xgd 2023|category do choi');
    expect(buildMarketSearchQuery({ name, brand: code, model: 'XGD-2024' }, '').model).toBe('xgd-2024');
  });
  it.each(['Xe ô tô điện trẻ em XGD-2024', 'Xe ô tô điện trẻ em', 'Xe đẩy XGD-2023', 'Xe ô tô mô hình XGD-2023',
    'Điều khiển từ xa cho xe ô tô điện XGD-2023', 'Ắc quy xe ô tô điện XGD-2023', 'Pin xe ô tô điện XGD-2023',
    'Bánh xe ô tô điện XGD-2023', 'Động cơ xe ô tô điện XGD-2023', 'Xe ô tô điện XGD-2023 Pro'])('rejects a different identity/accessory: %s', title => {
    expect(externalReferenceMatches({ title }, query)).toBe(false);
  });
  it('still distinguishes named lines when no code or maker is supplied', () => {
    const named = buildMarketSearchQuery({ name: 'Ghế rung Joie Dreamer cho bé' }, 'Ghế rung');
    expect(externalReferenceMatches({ title: 'Ghế rung Joie Serina cho bé' }, named)).toBe(false);
    const series = buildMarketSearchQuery({ name: 'Xe đẩy NovaBrand Grow 1234', brand: 'NovaBrand', model: 'Grow' }, 'Xe đẩy');
    expect(externalReferenceMatches({ title: 'Xe đẩy NovaBrand Grow 1234' }, series)).toBe(true);
    expect(externalReferenceMatches({ title: 'Xe đẩy NovaBrand Grow 1235' }, series)).toBe(false);
  });
  it('shows a matching source of unknown condition without turning it into valuation evidence', async () => {
    const input = { listingType: 'SALE', name, categoryId: 'toys', condition: 'NEW', sellerPrice: 3000000 } satisfies PricingSuggestionDto;
    const references = normalizeExternalReferences([{ title: 'Xe ô tô điện trẻ em Mec XGD-2023', price: 1736500, currency: 'VND',
      condition: 'UNKNOWN', source: 'shop.example', sourceUrl: 'https://shop.example/xgd?utm_source=test' }], query);
    expect(references).toHaveLength(1);
    const empty = prepareMarketReference(input, [], null);
    const external = { ...prepareMarketReference(input, references.map(item => ({ name: item.title, brand: null, model: null, categoryId: 'toys', condition: item.condition ?? 'UNKNOWN', price: item.price, usageDuration: null, hasDefects: null })), 'TITLE_CATEGORY'), references, strongMatchCount: 0 };
    const market = { ...empty, marketSearchSuccess: true, summary: { internal: empty, external, combined: empty.statistics } };
    const ai = { analyzePricing: vi.fn() };
    const service = new PricingSuggestionService({ category: { findFirst: async () => ({ name: 'Đồ chơi' }) } } as unknown as PrismaService,
      { references: async () => market } as unknown as MarketReferenceService, new PricingBaselineService(), ai, new ConfigService({ AI_PRICING_ENABLED: false }));
    const result = await service.suggest(input);
    expect(result).toMatchObject({ status: 'INSUFFICIENT_DATA', similarListingCount: 0, referenceProducts: [],
      productIdentity: { brand: null, model: 'xgd-2023' }, matchedProducts: [{ title: references[0].title, price: 1736500, condition: 'UNKNOWN', sourceUrl: 'https://shop.example/xgd' }] });
    expect(ai.analyzePricing).not.toHaveBeenCalled();
    const estimated = await service.suggest({ ...input, brand: 'XGD-2023', model: 'XGD-2023', condition: 'GOOD',
      originalPrice: 1200000, usageDuration: 'THREE_TO_SIX_MONTHS', hasDefects: false });
    expect(estimated).toMatchObject({ status: 'AVAILABLE', recommendedPrice: 741000, pricingMethod: 'RULE_FALLBACK',
      productIdentity: { brand: null, model: 'xgd-2023' }, referenceProducts: [], matchedProducts: [{ price: 1736500, condition: 'UNKNOWN' }] });
    if (estimated.status === 'AVAILABLE') expect(estimated.summary).toContain('chưa có giá thị trường đủ điều kiện');
  });
});
