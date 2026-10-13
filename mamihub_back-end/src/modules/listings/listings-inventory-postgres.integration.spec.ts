import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../database/prisma.service.js';
import type { VietnamLocationsService } from '../locations/vietnam-locations.service.js';
import { ListingsService } from './listings.service.js';
import { OrdersService } from '../orders/orders.service.js';
import { CartService } from '../cart/cart.service.js';
import { verifyTestDatabase } from '../../../test/test-safety.mjs';
import { migrateFixtureSchema } from '../../../test/migration-fixture.js';

const connectionString = process.env.ORDER_TEST_DATABASE_URL;
vi.setConfig({ testTimeout: 30000 });
describe.skipIf(!connectionString)('PR-2A inventory on full historical PostgreSQL migrations', () => {
  const schema = `order_test_${randomUUID().replaceAll('-', '')}`;
  const applicationName = `pr2a_${randomUUID()}`;
  let connection: Client; let db: PrismaClient; let listings: ListingsService; let orders: OrdersService;
  beforeAll(async () => {
    await verifyTestDatabase(); connection = new Client({ connectionString }); await connection.connect();
    await migrateFixtureSchema(connection, schema);
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString, application_name: applicationName }, { schema }) });
    const serviceDb = db as unknown as PrismaService;
    listings = new ListingsService(serviceDb, {} as VietnamLocationsService);
    orders = new OrdersService(serviceDb, new CartService(serviceDb));
  }, 60000);
  afterAll(async () => {
    await verifyTestDatabase(); await db?.$disconnect();
    if (connection) {
      if (!/^order_test_[a-f0-9]{32}$/.test(schema)) throw new Error('Unsafe cleanup');
      await connection.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`); await connection.end();
    }
  });
  async function fixture(stock = 3) {
    const key = randomUUID();
    const [seller, buyer, outsider] = await Promise.all(['seller', 'buyer', 'outsider'].map(name => db.user.create({ data: { email: `${name}-${key}@example.test`, name } })));
    const category = await db.category.create({ data: { name: key, slug: key } });
    const product = await db.listing.create({ data: { name: 'Inventory fixture', description: 'Original listing description', slug: key, sellerId: seller.id, categoryId: category.id,
      price: 550000, stock, status: 'ACTIVE', listingType: 'SALE', condition: 'GOOD', imageAlt: 'Fixture', conditionDescription: 'Good', location: 'Fixture' } });
    const address = await db.address.create({ data: { userId: buyer.id, recipientName: 'Fixture buyer', phone: '0900000000', address: 'Fixture address' } });
    await db.cartItem.create({ data: { userId: buyer.id, productId: product.id, quantity: 1 } });
    const checkout = () => orders.create(buyer.id, { addressId: address.id, productIds: [product.id], paymentMethod: 'COD' });
    const current = () => db.listing.findUniqueOrThrow({ where: { id: product.id } });
    return { seller, buyer, outsider, category, product, address, checkout, current };
  }
  // Prove overlap with two real PostgreSQL lock waiters, not just Promise.all.
  async function overlap(id: string, operations: () => Promise<unknown>[]) {
    const locker = new Client({ connectionString }); await locker.connect(); await locker.query('BEGIN');
    await locker.query(`SELECT id FROM "${schema}"."Listing" WHERE id=$1 FOR UPDATE`, [id]);
    const results = Promise.allSettled(operations());
    try {
      await vi.waitFor(async () => {
        const count = await connection.query<{ count: string }>('SELECT count(*) FROM pg_stat_activity WHERE application_name=$1 AND wait_event_type=$2', [applicationName, 'Lock']);
        expect(Number(count.rows[0].count)).toBeGreaterThanOrEqual(2);
      }, { timeout: 4000, interval: 20 });
      await locker.query('COMMIT');
    } finally { await locker.query('ROLLBACK'); await locker.end(); }
    const settled = await results;
    for (const result of settled) if (result.status === 'rejected') {
      const reason: unknown = result.reason;
      expect(reason).toMatchObject({ status: 409 });
      expect(reason).toBeInstanceOf(Error);
      if (reason instanceof Error) expect(reason.message).not.toMatch(/Prisma|P20\d\d|SELECT|database/i);
    }
    return settled;
  }
  it.each(['PROCESSING', 'PREPARING', 'SHIPPING', 'RETURN_REQUESTED'] as const)('blocks SALE to FREE with available stock and %s allocation', async status => {
    const f = await fixture(); const order = await f.checkout();
    if (status !== 'PROCESSING') await orders.sellerAction(f.seller.id, order.id, 'ACCEPT');
    if (status === 'SHIPPING' || status === 'RETURN_REQUESTED') await orders.sellerAction(f.seller.id, order.id, 'SHIP');
    if (status === 'RETURN_REQUESTED') await orders.inspect(f.buyer.id, order.id, false);
    expect(await f.current()).toMatchObject({ stock: 2, status: 'ACTIVE' });
    await expect(listings.save(f.seller.id, { listingType: 'FREE_EXCHANGE', price: 0 }, f.product.id)).rejects.toThrow('allocated');
    expect(await f.current()).toMatchObject({ stock: 2, listingType: 'SALE' });
    expect(await db.orderItem.findFirstOrThrow({ where: { orderId: order.id } })).toMatchObject({ status, quantity: 1, unitPrice: 550000 });
  });
  it('allows valid available-stock adjustment; rejects missing/stale baseline and invalid quantity', async () => {
    const f = await fixture(); await f.checkout();
    await expect(listings.save(f.seller.id, { stock: 3 }, f.product.id)).rejects.toThrow('Reload');
    await expect(listings.save(f.seller.id, { stock: 3, expectedStock: 3 }, f.product.id)).rejects.toThrow('changed');
    for (const stock of [-1, 0, 1.5, 1000]) await expect(listings.save(f.seller.id, { stock, expectedStock: 2 }, f.product.id)).rejects.toThrow('Invalid');
    await listings.save(f.seller.id, { stock: 1, expectedStock: 2 }, f.product.id);
    expect(await f.current()).toMatchObject({ stock: 1, listingType: 'SALE', status: 'PENDING' });
    await listings.save(f.seller.id, { stock: 4, expectedStock: 1 }, f.product.id);
    expect((await f.current()).stock).toBe(4);
    expect(await db.orderItem.count({ where: { productId: f.product.id, status: 'PROCESSING', quantity: 1 } })).toBe(1);
  });
  it('protects ownership and SOLD while allocated; permits hide/delete and continued fulfillment', async () => {
    const f = await fixture(); const order = await f.checkout();
    await expect(listings.save(f.outsider.id, { price: 600000 }, f.product.id)).rejects.toThrow('not found');
    await expect(listings.remove(f.outsider.id, f.product.id)).rejects.toThrow();
    await expect(listings.state(f.seller.id, f.product.id, 'SOLD')).rejects.toThrow();
    await listings.state(f.seller.id, f.product.id, 'HIDDEN'); await listings.remove(f.seller.id, f.product.id);
    expect(await f.current()).toMatchObject({ stock: 2, status: 'HIDDEN', deletedAt: expect.any(Date) });
    await orders.sellerAction(f.seller.id, order.id, 'ACCEPT'); await orders.sellerAction(f.seller.id, order.id, 'SHIP'); await orders.inspect(f.buyer.id, order.id, true);
    expect((await f.current()).stock).toBe(2); expect((await orders.get(f.buyer.id, order.id)).status).toBe('DELIVERED');
  });
  it.each(['PENDING', 'ACCEPTED'] as const)('prevents FREE to SALE with %s exchange', async status => {
    const f = await fixture(); await db.listing.update({ where: { id: f.product.id }, data: { listingType: 'FREE_EXCHANGE', price: 0 } });
    await db.exchangeRequest.create({ data: { productId: f.product.id, requesterId: f.buyer.id, status } });
    await expect(listings.save(f.seller.id, { listingType: 'SALE', price: 550000 }, f.product.id)).rejects.toThrow(status === 'ACCEPTED' ? 'accepted exchange' : 'open exchange');
    expect((await f.current()).listingType).toBe('FREE_EXCHANGE');
  });
  it.each(['HIDDEN', 'DELETE'] as const)('%s and shipping can both commit without losing fulfillment', async action => {
    const f = await fixture(); const order = await f.checkout(); await orders.sellerAction(f.seller.id, order.id, 'ACCEPT');
    const results = await Promise.allSettled([orders.sellerAction(f.seller.id, order.id, 'SHIP'), action === 'DELETE' ? listings.remove(f.seller.id, f.product.id) : listings.state(f.seller.id, f.product.id, 'HIDDEN')]);
    expect(results.every(r => r.status === 'fulfilled')).toBe(true);
    await orders.inspect(f.buyer.id, order.id, true);
    expect(await f.current()).toMatchObject({ stock: 2, status: 'HIDDEN' });
    expect((await orders.get(f.buyer.id, order.id)).status).toBe('DELIVERED');
  });
  it('allows type conversion after completed allocations without rewriting order snapshots', async () => {
    const f = await fixture(); const order = await f.checkout();
    await orders.sellerAction(f.seller.id, order.id, 'ACCEPT'); await orders.sellerAction(f.seller.id, order.id, 'SHIP');
    const before = await orders.inspect(f.buyer.id, order.id, true);
    await listings.save(f.seller.id, { listingType: 'FREE_EXCHANGE', price: 0 }, f.product.id);
    expect(await orders.get(f.buyer.id, order.id)).toEqual(before);
    expect(await f.current()).toMatchObject({ stock: 2, listingType: 'FREE_EXCHANGE' });
  });
  it('fails closed for an aggregate-only legacy item status without inventing a recovery transition', async () => {
    const f = await fixture(); const order = await f.checkout();
    await db.orderItem.updateMany({ where: { orderId: order.id }, data: { status: 'PARTIALLY_COMPLETED' } });
    await expect(listings.save(f.seller.id, { listingType: 'FREE_EXCHANGE', price: 0 }, f.product.id)).rejects.toThrow('allocated');
    await expect(listings.state(f.seller.id, f.product.id, 'SOLD')).rejects.toThrow();
    expect(await f.current()).toMatchObject({ stock: 2, status: 'ACTIVE', listingType: 'SALE' });
  });
  it('serializes checkout versus quantity edit without restoring an allocated unit', async () => {
    const f = await fixture();
    const results = await overlap(f.product.id, () => [f.checkout(), listings.save(f.seller.id, { stock: 2, expectedStock: 3 }, f.product.id)]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1); expect((await f.current()).stock).toBe(2);
    const count = await db.order.count({ where: { userId: f.buyer.id } });
    expect(count).toBe(results[0].status === 'fulfilled' ? 1 : 0); expect(await db.cartItem.count({ where: { userId: f.buyer.id } })).toBe(count ? 0 : 1);
  });
  it('serializes SALE to FREE versus checkout; only conversion or allocation wins', async () => {
    const f = await fixture();
    const results = await overlap(f.product.id, () => [f.checkout(), listings.save(f.seller.id, { listingType: 'FREE_EXCHANGE', price: 0 }, f.product.id)]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    expect(await f.current()).toMatchObject(results[0].status === 'fulfilled' ? { stock: 2, listingType: 'SALE' } : { stock: 3, listingType: 'FREE_EXCHANGE' });
  });
  it('only one concurrent absolute stock edit on the same baseline commits', async () => {
    const f = await fixture(); const results = await overlap(f.product.id, () => [listings.save(f.seller.id, { stock: 2, expectedStock: 3 }, f.product.id), listings.save(f.seller.id, { stock: 5, expectedStock: 3 }, f.product.id)]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1); expect((await f.current()).stock).toBe(results[0].status === 'fulfilled' ? 2 : 5);
  });
  it.each(['CANCEL', 'RETURN'] as const)('%s racing stock edit restores only allocated quantity once', async action => {
    const f = await fixture(); const order = await f.checkout();
    if (action === 'RETURN') { await orders.sellerAction(f.seller.id, order.id, 'ACCEPT'); await orders.sellerAction(f.seller.id, order.id, 'SHIP'); await orders.inspect(f.buyer.id, order.id, false); }
    const release = () => action === 'CANCEL' ? orders.cancel(f.buyer.id, order.id) : orders.sellerAction(f.seller.id, order.id, 'RECEIVE_RETURN');
    const results = await overlap(f.product.id, () => [release(), listings.save(f.seller.id, { stock: 4, expectedStock: 2 }, f.product.id)]);
    expect(results[0].status).toBe('fulfilled'); const stock = results[1].status === 'fulfilled' ? 5 : 3;
    expect((await f.current()).stock).toBe(stock); await expect(release()).rejects.toThrow(); expect((await f.current()).stock).toBe(stock);
  });
  it.each(['HIDDEN', 'DELETE'] as const)('%s racing cancellation never reopens a withdrawn listing', async action => {
    const f = await fixture(1); const order = await f.checkout();
    const results = await overlap(f.product.id, () => [orders.cancel(f.buyer.id, order.id), action === 'DELETE' ? listings.remove(f.seller.id, f.product.id) : listings.state(f.seller.id, f.product.id, 'HIDDEN')]);
    expect(results.every(r => r.status === 'fulfilled')).toBe(true);
    expect(await f.current()).toMatchObject({ stock: 1, status: 'HIDDEN', ...(action === 'DELETE' ? { deletedAt: expect.any(Date) } : {}) });
  });
  it('keeps historical price/discount/shipping/address snapshots through edit and fulfillment', async () => {
    const f = await fixture(); const order = await f.checkout();
    await db.order.update({ where: { id: order.id }, data: { subtotal: 500000, total: 530000, discountAmount: 50000, couponCode: 'LEGACY-SNAPSHOT' } });
    const before = await orders.get(f.buyer.id, order.id);
    await listings.save(f.seller.id, { price: 600000, name: 'Edited listing' }, f.product.id);
    await db.category.update({ where: { id: f.category.id }, data: { hidden: true } }); await db.user.update({ where: { id: f.seller.id }, data: { suspendedAt: new Date() } });
    expect((await f.current()).stock).toBe(2);
    // Service compatibility only; HTTP must still deny a suspended seller session.
    await orders.sellerAction(f.seller.id, order.id, 'ACCEPT'); await orders.sellerAction(f.seller.id, order.id, 'SHIP'); await orders.inspect(f.buyer.id, order.id, true);
    const after = await orders.get(f.buyer.id, order.id);
    expect(after).toMatchObject({ totals: before.totals, address: before.address, couponCode: before.couponCode, discountAmount: before.discountAmount, status: 'DELIVERED' });
    const snapshots = (items: typeof before.items) => items.map(({ productId, sellerId, productName, quantity, unitPrice, image }) => ({ productId, sellerId, productName, quantity, unitPrice, image }));
    expect(snapshots(after.items)).toEqual(snapshots(before.items)); expect((await f.current()).stock).toBe(2);
  });
});
