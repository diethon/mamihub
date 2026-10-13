import { assertNoCoupon } from './transaction-policy.js';

describe('MVP transaction policy shared with future PurchaseRequest handlers', () => {
  it.each(['MAMI50', '', ' ', null, undefined, 0, false, [], {}])('rejects the couponCode field regardless of value (%j)', couponCode => {
    expect(() => assertNoCoupon({ couponCode })).toThrow('MVP không hỗ trợ');
  });
  it('allows a transaction without a coupon field', () => {
    expect(() => assertNoCoupon({ productIds: ['listing'], paymentMethod: 'COD' })).not.toThrow();
  });
});
