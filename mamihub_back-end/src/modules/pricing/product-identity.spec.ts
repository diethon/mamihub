import { acceptedIdentity } from './product-identity.js';
import { assessSuggestedPrice } from './pricing.policy.js';
import { acceptedAiSummary } from './pricing-ai.validation.js';

describe('AI product identity cleanup', () => {
  it('accepts diacritics and removed sales words, keeping only words from the original title', () => {
    expect(acceptedIdentity({ name: 'Xe đẩy Joie Versatrax', brand: 'Joie', model: 'Versatrax' }, 'xe day joie versatrax cu'))
      .toEqual({ name: 'Xe đẩy Joie Versatrax', brand: 'Joie', model: 'Versatrax' });
    expect(acceptedIdentity({ name: 'Xe đẩy Aprica Karoon Air', brand: 'Aprica', model: null }, 'THANH LÝ GẤP xe đẩy aprica karoon air siêu nhẹ giá rẻ'))
      .toMatchObject({ name: 'Xe đẩy Aprica Karoon Air', model: null });
  });
  it('rejects invented words, brands or models', () => {
    expect(acceptedIdentity({ name: 'Xe đẩy Joie Versatrax Signature', brand: 'Joie', model: null }, 'xe day joie versatrax')).toBeNull();
    expect(acceptedIdentity({ name: 'Xe đẩy Versatrax', brand: 'Joie', model: null }, 'xe day versatrax')).toMatchObject({ brand: null });
  });
  it('rejects cleanups that drop quantity, combo, size or model numbers', () => {
    expect(acceptedIdentity({ name: 'Bình sữa Hegen', brand: 'Hegen', model: null }, 'Combo 3 bình sữa Hegen 240ml')).toBeNull();
    expect(acceptedIdentity({ name: 'Combo 3 bình sữa Hegen 240ml', brand: 'Hegen', model: null }, 'Combo 3 bình sữa Hegen 240ml giá rẻ')).not.toBeNull();
    expect(acceptedIdentity({ name: 'Máy hâm sữa Fatz Baby', brand: 'Fatz Baby', model: null }, 'Máy hâm sữa Fatz Baby FB3003SL')).toBeNull();
  });
  it('ignores malformed responses', () => {
    expect(acceptedIdentity('Xe đẩy', 'Xe đẩy')).toBeNull();
    expect(acceptedIdentity({ name: 12 }, 'Xe đẩy')).toBeNull();
  });
});

describe('price assessment with sparse evidence', () => {
  const range = { recommendedPrice: 263000, minPrice: 184000, maxPrice: 342000 };
  it('does not call a price high or low from a single comparable', () => {
    expect(assessSuggestedPrice(400000, range, 'LOW', 1)).toBe('FAIR');
    expect(assessSuggestedPrice(1300000, range, 'LOW', 1)).toBe('FAIR');
    expect(assessSuggestedPrice(50000, range, 'LOW', 0)).toBe('FAIR');
    expect(assessSuggestedPrice(400000, range, 'LOW', 5)).toBe('HIGH');
  });
});

describe('AI summary validation', () => {
  const context = { product: { name: 'Ghế ăn IKEA Antilop', category: 'Ghế ăn', condition: 'GOOD' as const, sellerPrice: 400000, originalPrice: 690000 },
    market: { similarListingCount: 2, minPrice: 300000, maxPrice: 400000, medianPrice: 350000, averagePrice: 350000 },
    baseline: { recommendedPrice: 330000, minPrice: 280000, maxPrice: 390000 }, references: [{ title: 'Ghế ăn IKEA Antilop', price: 300000, condition: 'GOOD' as const, source: 'chotot.com' }] };
  it('accepts amounts the backend computed or sources stated, including rounded wording', () => {
    expect(acceptedAiSummary('Hai tin rao cũ trên Chợ Tốt có giá 300.000đ và 400k, nên mức hợp lý khoảng 280k – 390k.', context)).toBeTruthy();
    expect(acceptedAiSummary('Giá mới khoảng 0,69 triệu; ghế dùng 6–12 tháng nên hợp lý quanh 330.000đ.', context)).toBeTruthy();
  });
  it('rejects invented amounts, percentages and empty text', () => {
    expect(acceptedAiSummary('Giá thị trường khoảng 520.000đ nên bạn có thể tăng giá.', context)).toBeUndefined();
    expect(acceptedAiSummary('Giá của bạn cao hơn 20% so với thị trường hiện nay.', context)).toBeUndefined();
    expect(acceptedAiSummary('ngắn', context)).toBeUndefined();
  });
});
