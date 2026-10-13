import { productView, userView, orderView } from './serializers.js';
import type { Order, OrderItem } from '../generated/prisma/client.js';

it('omits the exact listing address from public serializers', () => {
  // Only fields used by this serializer are needed to exercise the privacy boundary.
  const listing = { addressLine: '12 Private Street', images: [], createdAt: new Date(), ageMin: null, ageMax: null } as unknown as Parameters<typeof productView>[0];
  expect(productView(listing)).not.toHaveProperty('addressLine');
  expect(JSON.stringify(productView(listing))).not.toContain('12 Private Street');
});

it('preserves a historical gross-subtotal discounted snapshot on read, without applying new zero-discount rules', () => {
  // Read-only compatibility fixture; deliberately not inserted through the unchanged SQL CHECK (BASE-001).
  const item: OrderItem = { id: 'item', orderId: 'legacy', productId: 'product', sellerId: 'seller', productName: 'Historical product',
    image: '', quantity: 1, unitPrice: 500000, status: 'PROCESSING', inspection: null, updatedAt: new Date() };
  const order: Order & { items: OrderItem[] } = { id: 'legacy', userId: 'buyer', addressId: 'address', purchaseRequestId: null, addressSnapshot: {}, createdAt: new Date(),
    status: 'PROCESSING', paymentMethod: 'COD', subtotal: 500000, shipping: 30000, total: 480000,
    couponId: 'legacy-coupon', couponCode: 'OLD50', discountAmount: 50000, inspection: null, items: [item] };
  expect(orderView(order)).toMatchObject({ couponCode: 'OLD50', discountAmount: 50000, totals: { subtotal: 500000, shipping: 30000, voucherDiscount: 50000, total: 480000 }, payableTotal: 480000 });
  expect(order).toMatchObject({ total: 480000, discountAmount: 50000, couponCode: 'OLD50' });
  const multiSeller: Order & { items: OrderItem[] } = { ...order, subtotal: 1000000, shipping: 60000, discountAmount: 100000, total: 960000,
    items: [item, { ...item, id: 'other-item', sellerId: 'other-seller' }] };
  const view = orderView(multiSeller);
  expect(view.totals.total).toBe(960000);
  expect(view.fulfillments).toHaveLength(2);
  expect(view.fulfillments.reduce((sum, group) => sum + group.discountAmount, 0)).toBe(100000);
  expect(view.fulfillments.reduce((sum, group) => sum + group.total, 0)).toBe(view.totals.total);
});

it('serializes a linked nullable-address fixture without fabricating delivery contact', () => {
  const order: Order & { items: OrderItem[] } = {
    id: 'schema-only-meeting', userId: 'buyer', purchaseRequestId: 'request', addressId: null,
    addressSnapshot: {}, createdAt: new Date(), status: 'PREPARING', paymentMethod: 'COD',
    subtotal: 100000, shipping: 0, total: 100000, couponId: null, couponCode: null,
    discountAmount: 0, inspection: null, items: [],
  };
  const view = orderView(order);
  expect(view).toMatchObject({ addressId: null, address: {}, discountAmount: 0, totals: { total: 100000 } });
  expect(view).not.toHaveProperty('purchaseRequest');
  expect(view.address).not.toHaveProperty('phone');
});

it.each([null, 'private-password-hash'])('exposes password availability only on the private account view (%s)', passwordHash => {
  const user = { id: 'account', joinedAt: new Date(), email: 'account@example.test', emailVerifiedAt: new Date(), passwordHash, googleId: 'private-google-id' } as unknown as Parameters<typeof userView>[0];
  const privateView = userView(user, true);
  expect(privateView.hasPassword).toBe(Boolean(passwordHash));
  expect(userView(user)).not.toHaveProperty('hasPassword');
  expect(privateView).not.toHaveProperty('passwordHash');
  expect(privateView).not.toHaveProperty('googleId');
  expect(JSON.stringify(privateView)).not.toContain('private-password-hash');
});
