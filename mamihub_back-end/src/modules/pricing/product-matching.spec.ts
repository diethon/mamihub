import {
  buildMarketSearchQuery,
  externalReferenceMatches,
  normalizeExternalReferences,
  referenceMatchingFactor,
} from './external-market.validation.js';
import {
  buildWebMarketQuery,
  referencesFromSearchAnnotations,
} from './openrouter-web-search.validation.js';
import { externalMarketCacheKey } from './external-market-cache.service.js';
import { prepareMarketReference } from './market-evidence.js';
import { productSpecifications } from './product-specifications.js';

describe('category-independent market validation', () => {
  it('preserves a declared maker even when its name resembles descriptive prose', () => {
    const query = buildMarketSearchQuery(
      { name: 'Máy hút sữa Cho Mẹ CM-250', brand: 'Cho Mẹ', model: 'CM-250' },
      'Thiết bị cho mẹ',
    );
    expect(buildWebMarketQuery(query)).toBe(
      'cho mẹ cm-250 máy hút sữa giá việt nam',
    );
    expect(externalReferenceMatches({ title: query.title }, query)).toBe(true);
  });
  it.each([
    ['Máy hút sữa NovaBrand NB-250', 'Thiết bị cho mẹ', 'NovaBrand', 'NB-250'],
    [
      'Bình sữa LittleMaker LM-100 260ml',
      'Đồ dùng ăn uống',
      'LittleMaker',
      'LM-100',
    ],
    ['Xe đẩy TravelBrand TR-700', 'Xe đẩy', 'TravelBrand', 'TR-700'],
    ['Nôi ngủ BedMaker BD-200', 'Phòng ngủ cho bé', 'BedMaker', 'BD-200'],
    ['Sữa bột MilkBrand 400g', 'Sữa và thực phẩm', 'MilkBrand', null],
    ['Áo liền thân cotton size L', 'Quần áo', null, null],
    ['Bộ xếp hình gỗ cho bé', 'Đồ chơi', null, null],
    ['Áo ngực cho con bú MomBrand size M', 'Đồ dùng mẹ', 'MomBrand', null],
    ['Khay ăn dặm silicone', 'Đồ dùng ăn uống', null, null],
    ['Tã vải mềm cho bé', 'Vệ sinh cho bé', null, null],
  ])(
    'accepts verifiable matching evidence for %s without a brand/category allowlist',
    (name, category, brand, model) => {
      const query = buildMarketSearchQuery({ name, brand, model }, category);
      const row = {
        title: name,
        price: 250000,
        currency: 'VND',
        source: 'Mock source',
        condition: 'GOOD',
        category,
      };
      expect(normalizeExternalReferences([row], query)).toHaveLength(1);
      expect(buildWebMarketQuery(query)).toContain('giá việt nam');
      expect(
        externalReferenceMatches(
          { ...row, category: 'Unrelated category' },
          query,
        ),
      ).toBe(false);
    },
  );
  it('does not guess a brand/model from title or a duplicated multiword brand', () => {
    expect(
      buildMarketSearchQuery({ name: 'Ghế rung Joie Dreamer' }, 'Ghế rung'),
    ).toMatchObject({ brand: null, model: null });
    expect(
      buildMarketSearchQuery(
        {
          name: 'Ghế rung Any Multiword Company',
          brand: 'Any Multiword Company',
          model: 'Any Multiword Company',
        },
        'Ghế rung',
      ),
    ).toMatchObject({ brand: 'any multiword company', model: null });
  });
  it('normalizes candidate metadata symmetrically instead of discarding a correct SKU with duplicated maker fields', () => {
    const query = buildMarketSearchQuery(
      {
        name: 'Ghế ăn Umoo UM-0506 không bánh xe',
        brand: 'Umoo',
        model: 'Umoo',
      },
      'Ghế ăn',
    );
    expect(
      externalReferenceMatches(
        { title: query.title, brand: 'Umoo', model: 'Umoo' },
        query,
      ),
    ).toBe(true);
    expect(
      externalReferenceMatches(
        { title: query.title, brand: 'Umoo', model: 'UM-0507' },
        query,
      ),
    ).toBe(false);
  });
  it('preserves model/SKU and rejects accessories, unrelated models and ambiguous packs', () => {
    const query = buildMarketSearchQuery(
      {
        name: 'Máy hút sữa NovaBrand NB-250',
        brand: 'NovaBrand',
        model: 'NB-250',
      },
      'Thiết bị cho mẹ',
    );
    for (const title of [
      'Máy hút sữa NovaBrand NB-251',
      'Phụ kiện NovaBrand NB-250',
      'Combo NovaBrand NB-250',
      'Máy hút sữa OtherBrand NB-250',
    ]) {
      expect(
        normalizeExternalReferences(
          [{ title, price: 250000, currency: 'VND', source: 'Mock' }],
          query,
        ),
      ).toEqual([]);
    }
  });
  it('treats an accessory as the product when requested, but never substitutes its parent item or fees', () => {
    const query = buildMarketSearchQuery(
      { name: 'Khay ăn IKEA ANTILOP', brand: 'IKEA', model: 'ANTILOP' },
      'Phụ kiện',
    );
    const citation = (title: string, content: string) => ({
      type: 'url_citation',
      url_citation: { title, content, url: 'https://mock.example/fixture' },
    });
    expect(
      referencesFromSearchAnnotations(
        [citation(query.title, 'Giá khay: 150.000đ')],
        query,
        5,
      ).references,
    ).toHaveLength(1);
    expect(
      referencesFromSearchAnnotations(
        [citation('Ghế ăn IKEA ANTILOP có khay', 'Giá bán: 700.000đ')],
        query,
        5,
      ).references,
    ).toEqual([]);
    expect(
      referencesFromSearchAnnotations(
        [citation(query.title, 'Phí giao hàng: 30.000đ')],
        query,
        5,
      ).references,
    ).toEqual([]);
    expect(
      referencesFromSearchAnnotations(
        [citation(query.title, 'Giá khay: 150.000đ/tháng')],
        query,
        5,
      ).references,
    ).toEqual([]);
    expect(
      referencesFromSearchAnnotations(
        [citation(query.title, 'Cho thuê. Giá khay: 150.000đ')],
        query,
        5,
      ).references,
    ).toEqual([]);
    const pump = buildMarketSearchQuery(
      {
        name: 'Máy hút sữa NovaBrand NB-250',
        brand: 'NovaBrand',
        model: 'NB-250',
      },
      'Thiết bị cho mẹ',
    );
    expect(
      normalizeExternalReferences(
        [
          {
            title: 'Máy hút sữa NovaBrand NB-250 đầy đủ phụ kiện',
            price: 250000,
            currency: 'VND',
            source: 'Mock',
          },
        ],
        pump,
      ),
    ).toHaveLength(1);
  });
  it('allows missing attributes as weaker evidence but rejects explicit conflicting attributes', () => {
    const query = buildMarketSearchQuery(
      {
        name: 'Ghế ăn Umoo UM-0506 không bánh xe',
        brand: 'Umoo',
        model: 'UM-0506',
      },
      'Ghế ăn',
    );
    const partial = { title: 'Ghế ăn Umoo UM-0506' };
    expect(externalReferenceMatches(partial, query)).toBe(true);
    expect(referenceMatchingFactor(partial, query)).toBeLessThan(1);
    expect(
      externalReferenceMatches(
        { title: 'Ghế ăn Umoo UM-0506 có bánh xe' },
        query,
      ),
    ).toBe(false);
    const input = {
      listingType: 'SALE',
      name: query.title,
      categoryId: 'chairs',
      condition: 'GOOD',
      sellerPrice: 300000,
    } as const;
    const common = {
      name: partial.title,
      brand: 'Umoo',
      model: 'UM-0506',
      categoryId: 'chairs',
      condition: 'GOOD',
      usageDuration: null,
      hasDefects: false,
      price: 250000,
    } as const;
    const weak = prepareMarketReference(
      input,
      [{ ...common, matchingFactor: referenceMatchingFactor(partial, query) }],
      'BRAND_MODEL',
    );
    const full = prepareMarketReference(
      input,
      [{ ...common, name: query.title }],
      'BRAND_MODEL',
    );
    expect(weak.evidence?.averageQuality).toBeLessThan(
      full.evidence?.averageQuality ?? 0,
    );
  });
  it('compares quantities on the same axis, including equivalent units; separates sizes and variants in cache', () => {
    const query = buildMarketSearchQuery(
      { name: 'Bình sữa BrandX BX-123 1,5L', brand: 'BrandX', model: 'BX-123' },
      'Bình sữa',
    );
    expect(
      externalReferenceMatches(
        { title: 'Bình sữa BrandX BX-123 1500ml' },
        query,
      ),
    ).toBe(true);
    expect(
      externalReferenceMatches(
        { title: 'Bình sữa BrandX BX-123 250ml' },
        query,
      ),
    ).toBe(false);
    expect(externalMarketCacheKey(query)).toBe(
      externalMarketCacheKey({
        ...query,
        title: query.title.replace('1,5l', '1500ml'),
      }),
    );
    expect(productSpecifications('Sữa bột 400g').get('weight')).toEqual([400]);
    const clothing = buildMarketSearchQuery(
      { name: 'Áo liền thân CottonBrand size L', brand: 'CottonBrand' },
      'Quần áo',
    );
    expect(
      externalReferenceMatches(
        { title: 'Áo liền thân CottonBrand size M' },
        clothing,
      ),
    ).toBe(false);
    expect(externalMarketCacheKey(clothing)).not.toBe(
      externalMarketCacheKey({
        ...clothing,
        title: clothing.title.replace('size l', 'size m'),
      }),
    );
  });
});
