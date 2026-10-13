import { adminOrderView, buyerAddressSnapshot, legacySellerDelivery, sellerOrderSummary } from './order-privacy.js';
import { orderView } from './serializers.js';
import type { Order, OrderItem } from '../generated/prisma/client.js';
import { OrdersService } from '../modules/orders/orders.service.js';
import type { PrismaService } from '../database/prisma.service.js';
import type { CartService } from '../modules/cart/cart.service.js';
import { AdminService } from '../modules/admin/admin.service.js';

const snapshot = { id: 'internal-address', userId: 'buyer', recipientName: 'Private Recipient', phone: '0900000001',
  address: 'Private street', formattedAddress: 'Private formatted street', instructions: 'Private note',
  latitude: 21, longitude: 105, isDefault: true, label: 'Home', quietHours: { startHour: 13, endHour: 15 },
  unexpected: { email: 'hidden@example.test' } };
function saved(status: OrderItem['status'] = 'PROCESSING'): Order & { items: OrderItem[]; user: { id: string; name: string; email: string } } {
  const item: OrderItem = { id: 'item', orderId: 'order', productId: 'product', sellerId: 'seller', productName: 'Chair',
    image: '', quantity: 1, unitPrice: 500000, status, inspection: null, updatedAt: new Date() };
  return { id: 'order', userId: 'buyer', addressId: 'internal-address', purchaseRequestId: null, addressSnapshot: snapshot,
    createdAt: new Date(), status, paymentMethod: 'COD', subtotal: 750000, shipping: 60000, total: 810000,
    discountAmount: 50000, couponId: null, couponCode: 'HISTORICAL', inspection: null,
    items: [item, { ...item, id: 'item2', productId: 'other-product', sellerId: 'seller2', unitPrice: 300000 }],
    user: { id: 'buyer', name: 'Buyer', email: 'buyer@example.test' } };
}
function noContact(value: unknown) {
  const json = JSON.stringify(value);
  for (const secret of ['Private Recipient', '0900000001', 'Private street', 'Private formatted street', 'Private note', 'internal-address', 'hidden@example.test', 'buyer@example.test']) expect(json).not.toContain(secret);
  for (const key of ['address', 'addressId', 'addressSnapshot', 'phone', 'email', 'latitude', 'longitude']) expect(value).not.toHaveProperty(key);
}

describe('role-specific legacy order privacy projections', () => {
  it('seller summary retains only its items and the established discount/shipping allocation', () => {
    const order = saved(); const before = structuredClone(order); const result = sellerOrderSummary(order, 'seller');
    noContact(result); expect(JSON.stringify(result)).not.toContain('other-product');
    expect(result).toMatchObject({ subtotal: 500000, shipping: 30000, discountAmount: 31250, total: 498750 });
    expect(result.items).toHaveLength(1); expect(order).toEqual(before);
    expect(() => sellerOrderSummary(order, 'foreign')).toThrow('Order not found');
  });
  it('admin list/detail projection retains historical financial data without private buyer/entity fields', () => {
    const order = saved(); const result = adminOrderView(order); noContact(result);
    expect(result.buyer).toEqual({ id: 'buyer', name: 'Buyer' });
    expect(result).toMatchObject({ couponCode: 'HISTORICAL', discountAmount: 50000, totals: { subtotal: 750000, shipping: 60000, total: 810000 } });
    expect(result.items).toHaveLength(2);
  });
  it('buyer-owned history retains known address fields but no arbitrary nested snapshot data', () => {
    const result = orderView(saved('DELIVERED'));
    expect(result.address).toMatchObject({ recipientName: snapshot.recipientName, phone: snapshot.phone, address: snapshot.address, quietHours: snapshot.quietHours });
    expect(result.address).not.toHaveProperty('unexpected'); expect(buyerAddressSnapshot(null)).toEqual({});
    expect(buyerAddressSnapshot({ phone: { nested: 'private' }, quietHours: { startHour: 1, endHour: 2, hidden: 'private' } })).toEqual({ quietHours: { startHour: 1, endHour: 2 } });
  });
  it.each(['PROCESSING', 'CANCELLED', 'DELIVERED', 'RETURN_REQUESTED', 'PARTIALLY_COMPLETED'] as const)('denies legacy delivery for own group %s', status => {
    const result = legacySellerDelivery(saved(status), 'seller'); expect(result.available).toBe(false); noContact(result);
  });
  it.each(['PREPARING', 'SHIPPING'] as const)('only allowlists delivery fields for %s', status => {
    const result = legacySellerDelivery(saved(status), 'seller');
    expect(result).toEqual({ available: true, address: { recipientName: snapshot.recipientName, phone: snapshot.phone, address: snapshot.formattedAddress, instructions: snapshot.instructions } });
  });
  it('uses own group status, not aggregate order or another seller status', () => {
    const order = saved('PROCESSING'); order.status = 'PROCESSING'; order.items[0].status = 'SHIPPING';
    expect(legacySellerDelivery(order, 'seller').available).toBe(true);
    expect(legacySellerDelivery(order, 'seller2').available).toBe(false);
    order.items.push({ ...order.items[0], id: 'mixed', status: 'DELIVERED' });
    expect(legacySellerDelivery(order, 'seller').available).toBe(false);
  });
  it.each([null, [], {}, { recipientName: 'Recipient', phone: ' ', address: 'Street' }])('fails closed for malformed snapshots', value => {
    const order = saved('SHIPPING'); order.addressSnapshot = value;
    expect(legacySellerDelivery(order, 'seller').available).toBe(false);
  });
  it('does not activate linked Model B contact via legacy detail', () => {
    const order = saved('PREPARING'); order.purchaseRequestId = 'core-request';
    expect(legacySellerDelivery(order, 'seller')).toEqual({ available: false, reason: 'LINKED_ORDER_UNSUPPORTED' });
  });
  it('fails closed when a terminal parent conflicts with active legacy items', () => {
    const order = saved('SHIPPING'); order.status = 'CANCELLED';
    expect(legacySellerDelivery(order, 'seller').available).toBe(false);
  });
  it('service scopes seller detail by authenticated item owner and performs no writes', async () => {
    const db = { order: { findFirst: vi.fn().mockResolvedValue(saved('PREPARING')) } };
    const service = new OrdersService(db as unknown as PrismaService, {} as CartService);
    const result = await service.sellerDetail('seller', 'order'); expect(result.delivery.available).toBe(true);
    expect(db.order.findFirst).toHaveBeenCalledWith({ where: { id: 'order', items: { some: { sellerId: 'seller' } } }, include: { items: true } });
    db.order.findFirst.mockResolvedValue(null); await expect(service.sellerDetail('foreign', 'order')).rejects.toThrow('Order not found');
  });
  it('admin service queries never select address snapshots or buyer email', async () => {
    const order = saved(); const db = { order: { findMany: vi.fn().mockResolvedValue([order]), count: vi.fn().mockResolvedValue(1), findUnique: vi.fn().mockResolvedValue(order) }, $transaction: vi.fn((ops: Promise<unknown>[]) => Promise.all(ops)) };
    const service = new AdminService(db as unknown as PrismaService);
    noContact((await service.orders({ page: 1, limit: 20 })).items[0]); noContact(await service.order('order'));
    for (const query of [db.order.findMany.mock.calls[0][0], db.order.findUnique.mock.calls[0][0]]) {
      expect(query.select).not.toHaveProperty('addressSnapshot'); expect(query.select.user.select).toEqual({ id: true, name: true });
    }
  });
});
