import type { CheckoutDto } from '../cart/cart.dto.js';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Client } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../database/prisma.service.js';
import { OrdersService } from './orders.service.js';
import { CartService } from '../cart/cart.service.js';
import { CouponsService } from '../coupons/coupons.service.js';
import { publicListingWhere } from '../listings/listings.service.js';
import { verifyTestDatabase } from '../../../test/test-safety.mjs';
import { migrateFixtureSchema } from '../../../test/migration-fixture.js';
import { AdminService } from '../admin/admin.service.js';
import { ReportsService } from '../reports/reports.service.js';

const withLegacyCoupon = (dto: CheckoutDto, couponCode: string) => ({ addressId: dto.addressId, productIds: dto.productIds, paymentMethod: dto.paymentMethod, couponCode });

const connectionString = process.env.ORDER_TEST_DATABASE_URL;
vi.setConfig({ testTimeout: 30000 });
describe.skipIf(!connectionString)('order lifecycle and competing buyers on isolated PostgreSQL', () => {
  const schema = `order_test_${randomUUID().replaceAll('-', '')}`;
  let connection: Client; let db: PrismaClient; let orders: OrdersService; let cart: CartService;
  beforeAll(async () => {
    await verifyTestDatabase();
    connection = new Client({ connectionString }); await connection.connect();
    await migrateFixtureSchema(connection, schema);
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString }, { schema }) });
    const serviceDb = db as unknown as PrismaService;
    const coupons = new CouponsService(serviceDb); cart = new CartService(serviceDb, coupons); orders = new OrdersService(serviceDb, cart, coupons);
  }, 60000);
  afterAll(async () => {
    await verifyTestDatabase();
    await db?.$disconnect();
    if (connection) { if (!/^order_test_[a-f0-9]{32}$/.test(schema)) throw new Error('Unsafe cleanup target'); await connection.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`); await connection.end(); }
  });
  async function fixture(stock = 1) {
    const key = randomUUID();
    const [seller, seller2, buyer, buyer2, outsider] = await Promise.all(['seller','seller2','buyer','buyer2','outsider'].map(name => db.user.create({ data: { email: `${name}-${key}@example.test`, name } })));
    const category = await db.category.create({ data: { name: key, slug: key } });
    const product = await db.listing.create({ data: { name: 'Ghế ăn IKEA ANTILOP', slug: key, sellerId: seller.id, categoryId: category.id, price: 550000,
      stock, status: 'ACTIVE', listingType: 'SALE', condition: 'GOOD', imageAlt: 'Chair', conditionDescription: 'Good', location: 'Fixture', allowCod: true } });
    const addresses = await Promise.all([buyer, buyer2].map(person => db.address.create({ data: { userId: person.id, recipientName: 'Buyer', phone: '0900000000', address: 'Fixture' } })));
    await Promise.all([buyer, buyer2].map(person => db.cartItem.create({ data: { userId: person.id, productId: product.id, quantity: 1 } })));
    const checkout = (index = 0) => orders.create([buyer, buyer2][index].id, { addressId: addresses[index].id, productIds: [product.id], paymentMethod: 'COD' });
    return { seller, seller2, buyer, buyer2, outsider, category, product, addresses, checkout };
  }
  it('admin resolves a suspended seller PREPARING group once, preserves other groups and writes an audit', async () => {
    const f = await fixture();
    const admin = await db.user.create({ data: { email: `${randomUUID()}@example.test`, name: 'Support admin', role: 'ADMIN' } });
    const second = await db.listing.create({ data: { ...f.product, id: randomUUID(), slug: randomUUID(), sellerId: f.seller2.id } });
    await cart.put(f.buyer.id, second.id, 1);
    const order = await orders.create(f.buyer.id, { addressId: f.addresses[0].id, productIds: [f.product.id, second.id], paymentMethod: 'COD' });
    await orders.sellerAction(f.seller.id, order.id, 'ACCEPT');
    await new AdminService(db as unknown as PrismaService).suspend(admin.id, f.seller.id, true, 'Investigation');
    await expect(orders.cancel(f.buyer.id, order.id, f.seller.id)).rejects.toMatchObject({ status: 409 });
    await expect(orders.adminCancelGroup(f.buyer.id, order.id, f.seller.id, 'Investigation')).rejects.toMatchObject({ status: 403 });
    await expect(orders.adminCancelGroup(admin.id, order.id, f.seller.id, '  ')).rejects.toMatchObject({ status: 400 });
    const result = await orders.adminCancelGroup(admin.id, order.id, f.seller.id, 'Seller suspended');
    expect(result).toEqual({ message: 'Đã hủy nhóm hàng và hoàn kho.' });
    const current = await orders.get(f.buyer.id, order.id);
    expect(current.fulfillments.find(group => group.sellerId === f.seller.id)?.status).toBe('CANCELLED');
    expect(current.fulfillments.find(group => group.sellerId === f.seller2.id)?.status).toBe('PROCESSING');
    expect(current.payableTotal).toBe(580000);
    expect(await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).toMatchObject({ stock: 1, status: 'ACTIVE' });
    expect(await db.listing.count({ where: { ...publicListingWhere, id: f.product.id } })).toBe(0);
    expect(await db.listing.findUniqueOrThrow({ where: { id: second.id } })).toMatchObject({ stock: 0, status: 'RESERVED' });
    await expect(orders.adminCancelGroup(admin.id, order.id, f.seller.id, 'Retry')).rejects.toMatchObject({ status: 409 });
    expect(await db.adminAuditLog.findMany({ where: { targetId: order.id } })).toMatchObject([{ action: 'CANCEL_ORDER_GROUP', targetType: 'ORDER', actorId: admin.id, reason: 'Seller suspended' }]);
    expect((await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).stock).toBe(1);
  });
  it('competing admin and buyer cancellations release stock once', async () => {
    const f = await fixture(); const order = await f.checkout();
    const admin = await db.user.create({ data: { email: `${randomUUID()}@example.test`, name: 'Support admin', role: 'ADMIN' } });
    const results = await Promise.allSettled([orders.adminCancelGroup(admin.id, order.id, f.seller.id, 'Resolve request'), orders.cancel(f.buyer.id, order.id)]);
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect((await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).stock).toBe(1);
  });
  it('admin cannot restock shipping goods or cancel a completed group', async () => {
    const f = await fixture(); const order = await f.checkout();
    const admin = await db.user.create({ data: { email: `${randomUUID()}@example.test`, name: 'Support admin', role: 'ADMIN' } });
    await orders.sellerAction(f.seller.id, order.id, 'ACCEPT'); await orders.sellerAction(f.seller.id, order.id, 'SHIP');
    await expect(orders.adminCancelGroup(admin.id, order.id, f.seller.id, 'Unsafe cancellation')).rejects.toMatchObject({ status: 409 });
    await orders.inspect(f.buyer.id, order.id, true);
    await expect(orders.adminCancelGroup(admin.id, order.id, f.seller.id, 'Already delivered')).rejects.toMatchObject({ status: 409 });
    expect((await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).stock).toBe(0);
    expect(await db.adminAuditLog.count({ where: { targetId: order.id } })).toBe(0);
  });
  it('buyers can report reserved, sold and hidden purchased listings without exposing drafts to strangers', async () => {
    const f = await fixture(); await f.checkout(); const reports = new ReportsService(db as unknown as PrismaService);
    for (const status of ['RESERVED', 'SOLD', 'HIDDEN'] as const) {
      await db.listing.update({ where: { id: f.product.id }, data: { status } });
      expect(await reports.create(f.buyer.id, { productId: f.product.id, reason: 'SCAM', description: 'Purchase problem' })).toMatchObject({ reporterId: f.buyer.id, productId: f.product.id });
    }
    await expect(reports.create(f.outsider.id, { productId: f.product.id, reason: 'SCAM', description: '' })).rejects.toMatchObject({ status: 404 });
    await db.listing.update({ where: { id: f.product.id }, data: { status: 'DRAFT' } });
    await expect(reports.create(f.outsider.id, { productId: f.product.id, reason: 'SCAM', description: '' })).rejects.toMatchObject({ status: 404 });
    expect(await db.report.count({ where: { productId: f.product.id } })).toBe(3);
  });
  it('cart reveals only removable identifiers for unavailable listings and frees capacity after removal', async () => {
    const f = await fixture();
    await db.listing.update({ where: { id: f.product.id }, data: { status: 'HIDDEN' } });
    const hidden = await cart.get(f.buyer.id);
    expect(hidden.items).toEqual([]); expect(hidden.totals.total).toBe(0);
    expect(hidden.unavailableItems).toEqual([{ productId: f.product.id, quantity: 1 }]);
    expect((await cart.get(f.outsider.id)).unavailableItems).toEqual([]);
    const stale = await Promise.all(Array.from({ length: 99 }, () => db.listing.create({ data: { ...f.product, id: randomUUID(), slug: randomUUID(), status: 'SOLD', stock: 0 } })));
    await db.cartItem.createMany({ data: stale.map(product => ({ userId: f.buyer.id, productId: product.id, quantity: 1 })) });
    const available = await db.listing.create({ data: { ...f.product, id: randomUUID(), slug: randomUUID() } });
    await expect(cart.put(f.buyer.id, available.id, 1)).rejects.toMatchObject({ status: 400 });
    await cart.remove(f.buyer.id, f.product.id);
    await expect(cart.put(f.buyer.id, available.id, 1)).resolves.toMatchObject({ productId: available.id });
    const current = await cart.get(f.buyer.id);
    expect(current.items.map(item => item.productId)).toEqual([available.id]); expect(current.unavailableItems).toHaveLength(99);
  });
  it('only one concurrent buyer obtains the last unit; loser has no order and retains cart', async () => {
    const f = await fixture();
    const results = await Promise.allSettled([f.checkout(0), f.checkout(1)]);
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.find(result => result.status === 'rejected');
    expect(rejected?.status === 'rejected' && rejected.reason.message).toContain('hết hàng');
    expect(await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).toMatchObject({ stock: 0, status: 'RESERVED' });
    expect(await db.order.count({ where: { items: { some: { productId: f.product.id } } } })).toBe(1);
    expect(await db.cartItem.count({ where: { productId: f.product.id } })).toBe(1);
  });
  it('two remaining units allow two simultaneous orders', async () => {
    const f = await fixture(2);
    expect((await Promise.allSettled([f.checkout(0), f.checkout(1)])).every(result => result.status === 'fulfilled')).toBe(true);
    expect((await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).stock).toBe(0);
  });
  it('rejects coupons before any stock, cart, order or redemption mutation, including direct service calls', async () => {
    const f = await fixture();
    for (const couponCode of ['MAMI50', '', null]) {
      const dto = { addressId: f.addresses[0].id, productIds: [f.product.id], paymentMethod: 'COD' as const, couponCode };
      await expect(orders.create(f.buyer.id, dto)).rejects.toThrow('MVP không hỗ trợ');
    }
    await expect(cart.quote(f.buyer.id, [f.product.id], '')).rejects.toThrow('MVP không hỗ trợ');
    await expect(cart.quote(f.buyer.id, [f.product.id], 'MAMI50')).rejects.toThrow('MVP không hỗ trợ');
    expect((await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).stock).toBe(1);
    expect(await db.order.count({ where: { userId: f.buyer.id } })).toBe(0);
    expect(await db.couponRedemption.count({ where: { userId: f.buyer.id } })).toBe(0);
    expect(await db.cartItem.count({ where: { userId: f.buyer.id } })).toBe(1);
  });
  it('computes zero-discount totals and creates no duplicate order on double-click or retry of the same consumed cart', async () => {
    const f = await fixture(2);
    expect(await cart.quote(f.buyer.id, [f.product.id])).toMatchObject({ subtotal: 550000, shipping: 30000, voucherDiscount: 0, total: 580000 });
    const results = await Promise.allSettled([f.checkout(), f.checkout()]);
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    const stored = await db.order.findFirstOrThrow({ where: { userId: f.buyer.id } });
    expect(stored).toMatchObject({ subtotal: 550000, shipping: 30000, discountAmount: 0, couponCode: null, couponId: null, total: 580000 });
    await expect(f.checkout()).rejects.toThrow(); // Simulate retry after a lost response; no re-added cart.
    expect(await db.order.count({ where: { userId: f.buyer.id } })).toBe(1);
    expect(await db.couponRedemption.count({ where: { userId: f.buyer.id } })).toBe(0);
    expect((await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).stock).toBe(1);
  });
  it('reads and cancels a CHECK-valid historical discounted order without rewriting snapshots or restoring quota twice', async () => {
    const f = await fixture(); const created = await f.checkout();
    const code = randomUUID().toUpperCase();
    // Historical fixture has a stored net subtotal compatible with the unchanged CHECK.
    // This does not claim a fresh gross-subtotal discounted checkout works (BASE-001).
    const coupon = await db.coupon.create({ data: { code, name: 'Historical fixture', discountType: 'FIXED_AMOUNT', discountValue: 50000, usedCount: 1,
      startAt: new Date(Date.now() - 60000), endAt: new Date(Date.now() + 60000), status: 'DISABLED' } });
    await db.$transaction([
      db.order.update({ where: { id: created.id }, data: { subtotal: 500000, total: 530000, discountAmount: 50000, couponCode: code, couponId: coupon.id } }),
      db.couponRedemption.create({ data: { couponId: coupon.id, userId: f.buyer.id, orderId: created.id, discountAmount: 50000 } }),
    ]);
    const expected = { couponCode: code, discountAmount: 50000, totals: { subtotal: 500000, shipping: 30000, voucherDiscount: 50000, total: 530000 } };
    expect(await orders.get(f.buyer.id, created.id)).toMatchObject(expected);
    expect((await orders.list(f.buyer.id, { page: 1, limit: 100 })).items.find(order => order.id === created.id)).toMatchObject(expected);
    expect(await new AdminService(db as unknown as PrismaService).order(created.id)).toMatchObject(expected);
    expect((await orders.sellerOrders(f.seller.id, { page: 1, limit: 100 })).items.find(order => order.id === created.id)?.total).toBe(530000);
    await expect(orders.get(f.outsider.id, created.id)).rejects.toThrow();
    await orders.cancel(f.buyer.id, created.id);
    await expect(orders.cancel(f.buyer.id, created.id)).rejects.toThrow();
    expect(await orders.get(f.buyer.id, created.id)).toMatchObject(expected);
    expect((await db.coupon.findUniqueOrThrow({ where: { id: coupon.id } })).usedCount).toBe(0);
    expect(await db.couponRedemption.count({ where: { orderId: created.id } })).toBe(1);
    expect((await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).stock).toBe(1);
  });
  it('adding to cart does not reserve; a failed multi-item checkout rolls back all stock and keeps cart', async () => {
    const f = await fixture();
    expect((await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).stock).toBe(1);
    const second = await db.listing.create({ data: { ...f.product, id: randomUUID(), slug: randomUUID(), stock: 0 } });
    await db.cartItem.create({ data: { userId: f.buyer.id, productId: second.id, quantity: 1 } });
    await expect(orders.create(f.buyer.id, { addressId: f.addresses[0].id, productIds: [f.product.id, second.id], paymentMethod: 'COD' })).rejects.toThrow();
    expect((await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).stock).toBe(1);
    expect(await db.cartItem.count({ where: { userId: f.buyer.id } })).toBe(2);
  });
  it('requires the correct seller, valid transitions, and shipping before buyer confirmation', async () => {
    const f = await fixture(); const order = await f.checkout();
    await expect(orders.inspect(f.buyer.id, order.id, true)).rejects.toThrow('gửi hàng');
    await expect(orders.sellerAction(f.outsider.id, order.id, 'ACCEPT')).rejects.toThrow('đơn hàng');
    await expect(orders.sellerAction(f.seller.id, order.id, 'SHIP')).rejects.toThrow();
    await orders.sellerAction(f.seller.id, order.id, 'ACCEPT');
    expect((await orders.get(f.buyer.id, order.id)).status).toBe('PREPARING');
    await expect(orders.cancel(f.buyer.id, order.id)).rejects.toThrow();
    await orders.sellerAction(f.seller.id, order.id, 'SHIP');
    await expect(orders.inspect(f.outsider.id, order.id, true)).rejects.toThrow();
    expect(await orders.inspect(f.buyer.id, order.id, true)).toMatchObject({ status: 'DELIVERED', inspection: 'ACCEPTED' });
    expect(await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).toMatchObject({ status: 'SOLD', stock: 0 });
    await expect(orders.inspect(f.buyer.id, order.id, true)).rejects.toThrow();
  });
  it('seller rejection and buyer cancellation racing release inventory exactly once', async () => {
    const f = await fixture(); const order = await f.checkout();
    const results = await Promise.allSettled([orders.cancel(f.buyer.id, order.id), orders.sellerAction(f.seller.id, order.id, 'REJECT')]);
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).toMatchObject({ stock: 1, status: 'ACTIVE' });
    expect((await orders.get(f.buyer.id, order.id)).status).toBe('CANCELLED');
    await expect(orders.cancel(f.buyer.id, order.id)).rejects.toThrow();
  });
  it('does not reactivate an admin-hidden product when stock is returned', async () => {
    const f = await fixture(); const order = await f.checkout();
    await db.listing.update({ where: { id: f.product.id }, data: { status: 'HIDDEN' } });
    await orders.cancel(f.buyer.id, order.id);
    expect(await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).toMatchObject({ stock: 1, status: 'HIDDEN' });
  });
  it('refused delivery remains reserved until the owner confirms actual receipt and inspection', async () => {
    const f = await fixture(); const order = await f.checkout();
    await orders.sellerAction(f.seller.id, order.id, 'ACCEPT'); await orders.sellerAction(f.seller.id, order.id, 'SHIP');
    expect(await orders.inspect(f.buyer.id, order.id, false)).toMatchObject({ status: 'RETURN_REQUESTED' });
    expect((await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).stock).toBe(0);
    await expect(orders.sellerAction(f.outsider.id, order.id, 'RECEIVE_RETURN')).rejects.toThrow();
    await orders.sellerAction(f.seller.id, order.id, 'RECEIVE_RETURN');
    expect(await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).toMatchObject({ stock: 1, status: 'ACTIVE' });
    await expect(orders.sellerAction(f.seller.id, order.id, 'RECEIVE_RETURN')).rejects.toThrow();
  });
  it.each(['category', 'seller'])('restores quantity without exposing moderated %s or stranding it after moderation is lifted', async target => {
    const f = await fixture(); const order = await f.checkout();
    if (target === 'category') await db.category.update({ where: { id: f.category.id }, data: { hidden: true } });
    else await db.user.update({ where: { id: f.seller.id }, data: { suspendedAt: new Date() } });
    await orders.cancel(f.buyer.id, order.id);
    expect(await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).toMatchObject({ stock: 1, status: 'ACTIVE' });
    expect(await db.listing.count({ where: { ...publicListingWhere, id: f.product.id } })).toBe(0);
    if (target === 'category') await db.category.update({ where: { id: f.category.id }, data: { hidden: false } });
    else await db.user.update({ where: { id: f.seller.id }, data: { suspendedAt: null } });
    expect(await db.listing.count({ where: { ...publicListingWhere, id: f.product.id } })).toBe(1);
  });
  it('each seller controls only their own group and the buyer confirms only a shipped group', async () => {
    const f = await fixture();
    const product2 = await db.listing.create({ data: { ...f.product, id: randomUUID(), slug: randomUUID(), sellerId: f.seller2.id, price: 450000 } });
    await db.cartItem.create({ data: { userId: f.buyer.id, productId: product2.id, quantity: 1 } });
    const order = await orders.create(f.buyer.id, { addressId: f.addresses[0].id, productIds: [f.product.id, product2.id], paymentMethod: 'COD' });
    await orders.sellerAction(f.seller.id, order.id, 'ACCEPT'); await orders.sellerAction(f.seller.id, order.id, 'SHIP');
    const current = await orders.get(f.buyer.id, order.id);
    expect(current.fulfillments.find(group => group.sellerId === f.seller2.id)?.status).toBe('PROCESSING');
    await expect(orders.inspect(f.buyer.id, order.id, true)).rejects.toThrow('nhóm hàng');
    await expect(orders.inspect(f.buyer.id, order.id, true, f.seller2.id)).rejects.toThrow('gửi hàng');
    await orders.inspect(f.buyer.id, order.id, true, f.seller.id);
    await orders.sellerAction(f.seller2.id, order.id, 'REJECT');
    expect(await orders.get(f.buyer.id, order.id)).toMatchObject({ status: 'PARTIALLY_COMPLETED', payableTotal: 580000, totals: { total: 1060000 } });
    const own = await orders.sellerOrders(f.seller.id, { page: 1, limit: 100 });
    const sellerView = own.items.find(item => item.id === order.id);
    expect(sellerView?.items).toHaveLength(1); expect(sellerView?.status).toBe('DELIVERED'); expect(sellerView?.total).toBe(580000);
    expect(JSON.stringify(sellerView)).not.toContain(product2.id);
  });
  it.skip('[LEGACY-OUT-OF-SCOPE] full cancellation restores coupon quota and allows another discounted checkout', async () => {
    const f = await fixture(); const code = randomUUID().toUpperCase();
    const coupon = await db.coupon.create({ data: { code, name: 'Fixture', discountType: 'FIXED_AMOUNT', discountValue: 50000, usageLimit: 1, usageLimitPerUser: 1,
      startAt: new Date(Date.now() - 60000), endAt: new Date(Date.now() + 600000), status: 'ACTIVE' } });
    const order = await orders.create(f.buyer.id, withLegacyCoupon({ addressId: f.addresses[0].id, productIds: [f.product.id], paymentMethod: 'COD' }, code));
    await orders.cancel(f.buyer.id, order.id);
    expect((await db.coupon.findUniqueOrThrow({ where: { id: coupon.id } })).usedCount).toBe(0);
    expect(await db.couponRedemption.count({ where: { orderId: order.id } })).toBe(1);
    expect((await orders.get(f.buyer.id, order.id)).totals.total).toBe(530000);
    await cart.put(f.buyer.id, f.product.id, 1);
    expect(await orders.create(f.buyer.id, withLegacyCoupon({ addressId: f.addresses[0].id, productIds: [f.product.id], paymentMethod: 'COD' }, code))).toMatchObject({ discountAmount: 50000 });
  });
  it.each(['PROCESSING', 'PREPARING', 'SHIPPING', 'CANCELLED', 'DELIVERED', 'RETURN_REQUESTED'] as const)('Privacy-L1 read projections protect legacy %s without mutating data', async status => {
    const f = await fixture(); const created = await f.checkout();
    const sensitive = { recipientName: 'Privacy Recipient', phone: '0900000011', address: 'Private test street', instructions: 'Private note',
      id: f.addresses[0].id, userId: f.buyer.id, latitude: 21, longitude: 105, isDefault: true, unexpected: { email: f.buyer.email } };
    await db.order.update({ where: { id: created.id }, data: { addressSnapshot: sensitive, status } });
    await db.orderItem.updateMany({ where: { orderId: created.id }, data: { status } });
    const before = await db.order.findUniqueOrThrow({ where: { id: created.id }, include: { items: true } });
    const stock = await db.listing.findUniqueOrThrow({ where: { id: f.product.id } });
    const summary = (await orders.sellerOrders(f.seller.id, { page: 1, limit: 100 })).items.find(item => item.id === created.id);
    expect(summary).not.toHaveProperty('address'); expect(JSON.stringify(summary)).not.toContain(sensitive.phone);
    const detail = await orders.sellerDetail(f.seller.id, created.id);
    expect(detail.delivery.available).toBe(status === 'PREPARING' || status === 'SHIPPING');
    if (detail.delivery.available) expect(detail.delivery.address).toEqual({ recipientName: sensitive.recipientName, phone: sensitive.phone, address: sensitive.address, instructions: sensitive.instructions });
    else expect(JSON.stringify(detail)).not.toContain(sensitive.phone);
    await expect(orders.sellerDetail(f.outsider.id, created.id)).rejects.toThrow('Order not found');
    await expect(orders.sellerDetail(f.buyer.id, created.id)).rejects.toThrow('Order not found');
    await expect(orders.get(f.buyer2.id, created.id)).rejects.toThrow('Order not found');
    const buyerView = await orders.get(f.buyer.id, created.id); expect(buyerView.address).toMatchObject({ phone: sensitive.phone });
    expect(buyerView.address).not.toHaveProperty('unexpected');
    const admin = new AdminService(db as unknown as PrismaService);
    for (const view of [(await admin.orders({ page: 1, limit: 100, userId: f.buyer.id })).items[0], await admin.order(created.id)]) {
      expect(view).not.toHaveProperty('address'); expect(view).not.toHaveProperty('addressId');
      expect(view.buyer).toEqual({ id: f.buyer.id, name: f.buyer.name });
      expect(JSON.stringify(view)).not.toContain(sensitive.phone); expect(JSON.stringify(view)).not.toContain(f.buyer.email);
    }
    expect(await db.order.findUniqueOrThrow({ where: { id: created.id }, include: { items: true } })).toEqual(before);
    expect(await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).toEqual(stock);
  });
  it('Privacy-L1 preserves historical multi-seller discounts and limits contact to each active group', async () => {
    const f = await fixture(); const second = await db.listing.create({ data: { ...f.product, id: randomUUID(), slug: randomUUID(), sellerId: f.seller2.id, price: 450000 } });
    const sensitive = { recipientName: 'Historic Buyer', phone: '0900000012', address: 'Historical private street' };
    const order = await db.order.create({ data: { userId: f.buyer.id, addressId: f.addresses[0].id, addressSnapshot: sensitive,
      subtotal: 900000, shipping: 60000, total: 960000, discountAmount: 100000, couponCode: 'ARCHIVED',
      items: { create: [f.product, second].map(product => ({ productId: product.id, sellerId: product.sellerId, productName: product.name, image: '', quantity: 1, unitPrice: product.price, status: product.sellerId === f.seller.id ? 'SHIPPING' : 'CANCELLED' })) } } });
    const before = await db.order.findUniqueOrThrow({ where: { id: order.id }, include: { items: true } });
    const detail = await orders.sellerDetail(f.seller.id, order.id);
    expect(detail.delivery.available).toBe(true); expect(detail.items).toHaveLength(1); expect(JSON.stringify(detail)).not.toContain(second.id);
    const other = await orders.sellerDetail(f.seller2.id, order.id); expect(other.delivery.available).toBe(false); expect(JSON.stringify(other)).not.toContain(sensitive.phone);
    expect(detail.discountAmount + other.discountAmount).toBe(100000); expect(detail.total + other.total).toBe(960000);
    expect(await orders.get(f.buyer.id, order.id)).toMatchObject({ couponCode: 'ARCHIVED', discountAmount: 100000, totals: { subtotal: 900000, total: 960000 } });
    expect(await db.order.findUniqueOrThrow({ where: { id: order.id }, include: { items: true } })).toEqual(before);
  });
  it('migration backfill preserves delivered orders and holds rejected legacy deliveries for return', async () => {
    const f = await fixture(); const order = await f.checkout();
    await db.order.update({ where: { id: order.id }, data: { status: 'PROCESSING', inspection: 'REJECTED' } });
    await db.listing.update({ where: { id: f.product.id }, data: { status: 'SOLD' } });
    const migration = await readFile('prisma/migrations/202610080004_order_item_lifecycle/migration.sql', 'utf8');
    const backfill = migration.slice(migration.indexOf('UPDATE "OrderItem"'), migration.indexOf('ALTER TABLE "Listing"'));
    await connection.query(backfill);
    expect((await orders.get(f.buyer.id, order.id)).status).toBe('RETURN_REQUESTED');
    expect((await db.orderItem.findFirstOrThrow({ where: { orderId: order.id } })).status).toBe('RETURN_REQUESTED');
    expect((await db.listing.findUniqueOrThrow({ where: { id: f.product.id } })).status).toBe('RESERVED');
  });
});
