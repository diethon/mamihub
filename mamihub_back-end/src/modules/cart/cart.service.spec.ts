import { assertPurchasable, calculateTotals } from './cart.service.js';
const product = { status: 'ACTIVE' as const, listingType: 'SALE' as const, sellerId: 'seller', stock: 2, deletedAt: null, allowCod: true };
describe('cart business rules', () => {
  it.each([0, -1, 1.5, 100])('rejects invalid quantity %s', quantity => expect(() => assertPurchasable(product, 'buyer', quantity)).toThrow());
  it('rejects self purchases, free exchanges, unavailable listings and insufficient stock', () => {
    expect(() => assertPurchasable(product, 'seller', 1)).toThrow();
    expect(() => assertPurchasable({ ...product, listingType: 'FREE_EXCHANGE' }, 'buyer', 1)).toThrow();
    expect(() => assertPurchasable({ ...product, status: 'PENDING' }, 'buyer', 1)).toThrow();
    expect(() => assertPurchasable(product, 'buyer', 3)).toThrow();
    expect(() => assertPurchasable({ ...product, allowCod: false }, 'buyer', 1)).toThrow();
  });
  it('calculates authoritative totals and one shipping fee per seller', () => {
    const items = [{ userId: 'buyer', productId: 'a', quantity: 2, product: { sellerId: 'seller', price: 100000 } }, { userId: 'buyer', productId: 'b', quantity: 1, product: { sellerId: 'seller', price: 150000 } }];
    expect(calculateTotals(items)).toMatchObject({ subtotal: 350000, shipping: 30000, total: 380000, voucherDiscount: 0 });
    expect(calculateTotals([...items, { ...items[0], product: { sellerId: 'other', price: 10000 } }]).shipping).toBe(60000);
    expect(calculateTotals([]).total).toBe(0);
  });
  it('rejects totals beyond the database integer range', () => {
    expect(() => calculateTotals([{ userId: 'buyer', productId: 'a', quantity: 99, product: { sellerId: 'seller', price: 1000000000 } }])).toThrow();
  });
});
