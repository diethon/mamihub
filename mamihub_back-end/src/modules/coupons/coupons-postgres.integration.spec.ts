import type { CheckoutDto } from '../cart/cart.dto.js';
import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../database/prisma.service.js';
import { CouponsService } from './coupons.service.js';
import { CartService } from '../cart/cart.service.js';
import { OrdersService } from '../orders/orders.service.js';
import { verifyTestDatabase } from '../../../test/test-safety.mjs';
import { migrateFixtureSchema } from '../../../test/migration-fixture.js';

const withLegacyCoupon = (dto: CheckoutDto, couponCode: string) => ({ addressId: dto.addressId, productIds: dto.productIds, paymentMethod: dto.paymentMethod, couponCode });

describe.skipIf(!process.env.PRICING_TEST_DATABASE_URL || process.env.MAMIHUB_RUN_LEGACY_COUPON_TESTS !== 'true')('[LEGACY-OUT-OF-SCOPE] coupon creation concurrency; unsupported in MVP', () => {
  const schema = `coupon_test_${randomUUID().replaceAll('-', '')}`;
  let connection: Client; let db: PrismaClient; let orders: OrdersService; let coupons: CouponsService;
  let actorId: string;
  const buyers: { userId: string; addressId: string; productId: string }[] = [];
  beforeAll(async () => {
    await verifyTestDatabase();
    connection = new Client({ connectionString: process.env.PRICING_TEST_DATABASE_URL }); await connection.connect();
    await migrateFixtureSchema(connection, schema);
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.PRICING_TEST_DATABASE_URL }, { schema }) });
    const serviceDb = db as unknown as PrismaService; coupons = new CouponsService(serviceDb); orders = new OrdersService(serviceDb, new CartService(serviceDb, coupons), coupons);
    const seller = await db.user.create({ data: { email: 'seller@example.test', name: 'Seller' } });
    actorId = (await db.user.create({ data: { email: 'admin@example.test', name: 'Fixture admin', role: 'ADMIN' } })).id;
    const category = await db.category.create({ data: { name: 'Fixture', slug: 'fixture' } });
    for (const index of [0, 1]) {
      const user = await db.user.create({ data: { email: `buyer${index}@example.test`, name: 'Buyer' } });
      const address = await db.address.create({ data: { userId: user.id, recipientName: 'Buyer', phone: '0900000000', address: 'Fixture address' } });
      const product = await db.listing.create({ data: { name: 'Fixture product', slug: `product-${index}`, price: 500000, categoryId: category.id, sellerId: seller.id, status: 'ACTIVE', condition: 'GOOD', stock: 2, listingType: 'SALE', allowCod: true, imageAlt: 'Fixture', conditionDescription: 'Good', location: 'Fixture' } });
      await db.cartItem.create({ data: { userId: user.id, productId: product.id, quantity: 1 } });
      buyers.push({ userId: user.id, addressId: address.id, productId: product.id });
    }
    await coupons.create(actorId, { code: 'RACE50', name: 'Race', discountType: 'FIXED_AMOUNT', discountValue: 50000, minOrderAmount: 100000, usageLimit: 1, usageLimitPerUser: 1, targetType: 'ALL_USERS', startAt: new Date(Date.now() - 60000).toISOString(), endAt: new Date(Date.now() + 3600000).toISOString(), status: 'ACTIVE' });
  }, 60000);
  afterAll(async () => {
    await verifyTestDatabase();
    await db?.$disconnect();
    if (connection) { if (!/^coupon_test_[a-f0-9]{32}$/.test(schema)) throw new Error('Unsafe fixture cleanup target'); await connection.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`); await connection.end(); }
  });
  it('allows exactly one concurrent order for the last coupon use and rolls back losing stock/cart changes', async () => {
    const result = await Promise.allSettled(buyers.map(buyer => orders.create(buyer.userId, withLegacyCoupon({ addressId: buyer.addressId, productIds: [buyer.productId], paymentMethod: 'COD' }, 'RACE50'))));
    expect(result.filter(item => item.status === 'fulfilled')).toHaveLength(1);
    expect(result.filter(item => item.status === 'rejected')).toHaveLength(1);
    expect(await db.couponRedemption.count()).toBe(1);
    expect(await db.order.count()).toBe(1);
    expect(await db.cartItem.count()).toBe(1);
    expect((await db.coupon.findUniqueOrThrow({ where: { code: 'RACE50' } })).usedCount).toBe(1);
    const stock = (await db.listing.findMany()).map(row => row.stock).sort((a, b) => a - b); expect(stock).toEqual([1, 2]);
  });
  it('keeps code/discount/total snapshots after disabling the coupon', async () => {
    const original = await db.order.findFirstOrThrow();
    const coupon = await db.coupon.findUniqueOrThrow({ where: { code: 'RACE50' } });
    await expect(coupons.update(actorId, coupon.id, { discountValue: 1 })).rejects.toThrow('chỉ được sửa');
    await coupons.update(actorId, coupon.id, { status: 'DISABLED', name: 'Renamed' });
    const snapshot = await orders.get(original.userId, original.id);
    expect(snapshot).toMatchObject({ couponCode: 'RACE50', discountAmount: 50000, totals: { subtotal: 500000, voucherDiscount: 50000, total: 480000 } });
    expect(await db.adminAuditLog.count({ where: { actorId, targetId: coupon.id } })).toBe(2);
  });
  async function freshBuyer(email: string) {
    const buyer = await db.user.create({ data: { email, name: 'Quota buyer' } });
    const address = await db.address.create({ data: { userId: buyer.id, recipientName: 'Buyer', phone: '0900000000', address: 'Fixture' } });
    const seller = await db.user.findUniqueOrThrow({ where: { email: 'seller@example.test' } }); const category = await db.category.findFirstOrThrow();
    const productIds: string[] = [];
    for (const index of [0, 1]) {
      const product = await db.listing.create({ data: { name: 'Quota fixture', slug: randomUUID(), price: 500000, categoryId: category.id, sellerId: seller.id, status: 'ACTIVE', condition: 'GOOD', stock: 1, listingType: 'SALE', allowCod: true, imageAlt: 'Fixture', conditionDescription: 'Good', location: 'Fixture' } });
      await db.cartItem.create({ data: { userId: buyer.id, productId: product.id, quantity: 1 } }); productIds.push(product.id);
    }
    return { userId: buyer.id, addressId: address.id, productIds };
  }
  it('enforces per-user quota across concurrent orders with different products', async () => {
    const buyer = await freshBuyer('per-user@example.test');
    await coupons.create(actorId, { code: 'PERUSER', name: 'Per user', discountType: 'FIXED_AMOUNT', discountValue: 50000, minOrderAmount: 100000, usageLimit: null, usageLimitPerUser: 1, targetType: 'ALL_USERS', startAt: new Date(Date.now() - 60000).toISOString(), endAt: new Date(Date.now() + 3600000).toISOString(), status: 'ACTIVE' });
    const result = await Promise.allSettled(buyer.productIds.map(productId => orders.create(buyer.userId, withLegacyCoupon({ addressId: buyer.addressId, productIds: [productId], paymentMethod: 'COD' }, 'PERUSER'))));
    expect(result.filter(item => item.status === 'fulfilled')).toHaveLength(1);
    expect(await db.couponRedemption.count({ where: { userId: buyer.userId } })).toBe(1);
  });
  it('enforces first-order eligibility across different concurrent new-user coupons', async () => {
    const buyer = await freshBuyer('new-user@example.test');
    for (const code of ['FIRSTA', 'FIRSTB']) await coupons.create(actorId, { code, name: 'First order', discountType: 'FIXED_AMOUNT', discountValue: 50000, minOrderAmount: 100000, targetType: 'NEW_USERS', startAt: new Date(Date.now() - 60000).toISOString(), endAt: new Date(Date.now() + 3600000).toISOString(), status: 'ACTIVE' });
    const result = await Promise.allSettled(buyer.productIds.map((productId, index) => orders.create(buyer.userId, withLegacyCoupon({ addressId: buyer.addressId, productIds: [productId], paymentMethod: 'COD' }, index ? 'FIRSTB' : 'FIRSTA'))));
    expect(result.filter(item => item.status === 'fulfilled')).toHaveLength(1);
    expect(await db.order.count({ where: { userId: buyer.userId } })).toBe(1);
  });
});
