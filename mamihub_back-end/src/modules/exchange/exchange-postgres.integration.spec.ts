import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../database/prisma.service.js';
import type { VietnamLocationsService } from '../locations/vietnam-locations.service.js';
import { ListingsService } from '../listings/listings.service.js';
import { ExchangeService } from './exchange.service.js';
import { AdminService } from '../admin/admin.service.js';
import { verifyTestDatabase } from '../../../test/test-safety.mjs';
import { migrateFixtureSchema } from '../../../test/migration-fixture.js';

const connectionString = process.env.ORDER_TEST_DATABASE_URL;
vi.setConfig({ testTimeout: 30000 });
describe.skipIf(!connectionString)('PR-2B exchange on full historical PostgreSQL migrations', () => {
  // Reuse the existing strictly allowlisted disposable fixture schema prefix.
  const schema = `order_test_${randomUUID().replaceAll('-', '')}`;
  const applicationName = `pr2b_${randomUUID()}`;
  let connection: Client; let db: PrismaClient; let exchanges: ExchangeService; let listings: ListingsService; let admin: AdminService;
  beforeAll(async () => {
    await verifyTestDatabase(); connection = new Client({ connectionString }); await connection.connect();
    await migrateFixtureSchema(connection, schema);
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString, application_name: applicationName }, { schema }) });
    const serviceDb = db as unknown as PrismaService;
    exchanges = new ExchangeService(serviceDb); listings = new ListingsService(serviceDb, {} as VietnamLocationsService); admin = new AdminService(serviceDb);
  }, 60000);
  afterAll(async () => {
    await verifyTestDatabase(); await db?.$disconnect();
    if (connection) {
      if (!/^order_test_[a-f0-9]{32}$/.test(schema)) throw new Error('Unsafe cleanup');
      await connection.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`); await connection.end();
    }
  });
  async function fixture(status: 'PENDING' | 'ACCEPTED' = 'PENDING') {
    const key = randomUUID();
    const [owner, requester, other] = await Promise.all(['owner', 'requester', 'other'].map(name => db.user.create({ data: { email: `${name}-${key}@example.test`, name } })));
    const category = await db.category.create({ data: { name: key, slug: key } });
    const product = await db.listing.create({ data: { name: 'Free fixture', description: 'Free fixture description', slug: key, sellerId: owner.id, categoryId: category.id,
      price: 0, stock: 3, status: 'ACTIVE', listingType: 'FREE_EXCHANGE', condition: 'GOOD', imageAlt: 'Fixture', conditionDescription: 'Good', location: 'Fixture' } });
    const request = await db.exchangeRequest.create({ data: { productId: product.id, requesterId: requester.id, status } });
    const current = () => db.listing.findUniqueOrThrow({ where: { id: product.id } });
    const state = () => db.exchangeRequest.findUniqueOrThrow({ where: { id: request.id } });
    const action = (next: 'ACCEPTED' | 'COMPLETED' | 'REJECTED' | 'CANCELLED') => exchanges.transition(next === 'CANCELLED' ? requester.id : owner.id, request.id, next);
    return { owner, requester, other, category, product, request, current, state, action };
  }
  async function overlap(table: 'Listing' | 'ExchangeRequest', id: string, operations: () => Promise<unknown>[]) {
    const locker = new Client({ connectionString }); await locker.connect(); await locker.query('BEGIN');
    await locker.query(`SELECT id FROM "${schema}"."${table}" WHERE id=$1 FOR UPDATE`, [id]);
    const pending = Promise.allSettled(operations());
    try {
      await vi.waitFor(async () => {
        const result = await connection.query<{ count: string }>('SELECT count(*) FROM pg_stat_activity WHERE application_name=$1 AND wait_event_type=$2', [applicationName, 'Lock']);
        expect(Number(result.rows[0].count)).toBeGreaterThanOrEqual(2);
      }, { timeout: 4000, interval: 20 });
      await locker.query('COMMIT');
    } finally { await locker.query('ROLLBACK'); await locker.end(); }
    const results = await pending;
    for (const result of results) if (result.status === 'rejected') {
      expect(result.reason).toMatchObject({ status: 409 });
      const reason: unknown = result.reason;
      if (reason instanceof Error) expect(reason.message).not.toMatch(/Prisma|P20\d\d|SELECT|database/i);
    }
    return results;
  }
  it('creates only eligible free requests, allocates nothing and safely reconciles duplicate creation', async () => {
    const f = await fixture();
    await expect(exchanges.create(f.owner.id, { productId: f.product.id, message: '' })).rejects.toThrow('own');
    await expect(exchanges.create(f.requester.id, { productId: f.product.id, message: '' })).rejects.toMatchObject({ status: 409 });
    await exchanges.create(f.other.id, { productId: f.product.id, message: 'Fixture note' });
    expect((await exchanges.list(f.other.id, { page: 1, limit: 20 })).items).toHaveLength(1);
    expect((await f.current()).stock).toBe(3);
    expect(await db.exchangeRequest.count({ where: { productId: f.product.id } })).toBe(2);
  });
  it('concurrent duplicate creation commits exactly one open request and retry returns safe conflict', async () => {
    const f = await fixture(); const dto = { productId: f.product.id, message: '' };
    const results = await overlap('Listing', f.product.id, () => [exchanges.create(f.other.id, dto), exchanges.create(f.other.id, dto)]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    await expect(exchanges.create(f.other.id, dto)).rejects.toMatchObject({ status: 409 });
    expect(await db.exchangeRequest.count({ where: { productId: f.product.id, requesterId: f.other.id } })).toBe(1);
    expect((await f.current()).stock).toBe(3);
  });
  it.each(['PENDING', 'ACCEPTED'] as const)('denies %s request on a historical inconsistent SALE listing without mutating either row', async status => {
    const f = await fixture(status);
    // Deliberately malformed historical fixture, not an authorized Listing edit.
    await db.listing.update({ where: { id: f.product.id }, data: { listingType: 'SALE', price: 100000 } });
    const before = await f.current(); const request = await f.state();
    await expect(f.action(status === 'PENDING' ? 'ACCEPTED' : 'COMPLETED')).rejects.toMatchObject({ status: 409 });
    expect(await f.current()).toEqual(before); expect(await f.state()).toEqual(request);
    await expect(exchanges.create(f.other.id, { productId: f.product.id, message: '' })).rejects.toMatchObject({ status: 404 });
  });
  it.each(['PENDING', 'ACCEPTED'] as const)('denies self-request transition in a malformed %s historical row', async status => {
    const f = await fixture(status); await db.exchangeRequest.update({ where: { id: f.request.id }, data: { requesterId: f.owner.id } });
    await expect(f.action(status === 'PENDING' ? 'ACCEPTED' : 'COMPLETED')).rejects.toMatchObject({ status: 403 });
    expect((await f.current()).stock).toBe(3); expect((await f.state()).status).toBe(status);
  });
  it.each(['HIDDEN', 'RESERVED', 'DELETED', 'CATEGORY', 'OWNER', 'REQUESTER'] as const)('retains existing eligibility denial and committed request for %s; no automatic recovery', async condition => {
    for (const status of ['PENDING', 'ACCEPTED'] as const) {
      const f = await fixture(status);
      if (condition === 'HIDDEN' || condition === 'RESERVED') await db.listing.update({ where: { id: f.product.id }, data: { status: condition } });
      if (condition === 'DELETED') await db.listing.update({ where: { id: f.product.id }, data: { deletedAt: new Date() } });
      if (condition === 'CATEGORY') await db.category.update({ where: { id: f.category.id }, data: { hidden: true } });
      if (condition === 'OWNER' || condition === 'REQUESTER') await db.user.update({ where: { id: condition === 'OWNER' ? f.owner.id : f.requester.id }, data: { suspendedAt: new Date() } });
      const before = await f.current(); const request = await f.state();
      await expect(f.action(status === 'PENDING' ? 'ACCEPTED' : 'COMPLETED')).rejects.toMatchObject({ status: 409 });
      expect(await f.current()).toEqual(before); expect(await f.state()).toEqual(request);
      if (condition === 'REQUESTER' && status === 'PENDING') {
        // A different healthy requester remains eligible; suspension is not listing-wide.
        await expect(exchanges.create(f.other.id, { productId: f.product.id, message: '' })).resolves.toMatchObject({ status: 'PENDING' });
      } else await expect(exchanges.create(f.other.id, { productId: f.product.id, message: '' })).rejects.toThrow();
    }
  });
  it('refuses creation by a suspended requester without changing stock or requests', async () => {
    const f = await fixture(); await db.user.update({ where: { id: f.other.id }, data: { suspendedAt: new Date() } });
    const before = await f.current();
    await expect(exchanges.create(f.other.id, { productId: f.product.id, message: '' })).rejects.toMatchObject({ status: 403 });
    expect(await f.current()).toEqual(before); expect(await db.exchangeRequest.count({ where: { productId: f.product.id } })).toBe(1);
  });
  it.each(['owner', 'requester'] as const)('%s can cancel an accepted moderated exchange without restoring visibility or stock', async actor => {
    const f = await fixture('ACCEPTED');
    await db.listing.update({ where: { id: f.product.id }, data: { status: 'HIDDEN' } });
    const before = await f.current();
    await exchanges.transition(f[actor].id, f.request.id, 'CANCELLED');
    expect((await f.state()).status).toBe('CANCELLED');
    expect(await f.current()).toEqual(before);
    await expect(exchanges.transition(f[actor].id, f.request.id, 'CANCELLED')).rejects.toMatchObject({ status: 409 });
  });
  it('cancellation releases the accepted request constraint so a fresh request can be accepted', async () => {
    const f = await fixture('ACCEPTED');
    await f.action('CANCELLED');
    const fresh = await exchanges.create(f.other.id, { productId: f.product.id, message: '' });
    await exchanges.transition(f.owner.id, fresh.id, 'ACCEPTED');
    expect(await db.exchangeRequest.count({ where: { productId: f.product.id, status: 'ACCEPTED' } })).toBe(1);
    expect((await f.current()).stock).toBe(3);
  });
  it('enforces actor permissions; rejection and pending cancellation do not change listing stock/status', async () => {
    for (const next of ['ACCEPTED', 'REJECTED', 'COMPLETED', 'CANCELLED'] as const) {
      const f = await fixture(next === 'COMPLETED' ? 'ACCEPTED' : 'PENDING');
      await expect(exchanges.transition(f.other.id, f.request.id, next)).rejects.toMatchObject({ status: 403 });
      await expect(exchanges.transition(next === 'CANCELLED' ? f.owner.id : f.requester.id, f.request.id, next)).rejects.toMatchObject({ status: 403 });
      const before = await f.current(); await f.action(next);
      expect((await f.state()).status).toBe(next);
      if (next !== 'COMPLETED') expect((await f.current()).stock).toBe(before.stock);
      if (next === 'REJECTED' || next === 'CANCELLED') expect(await f.current()).toEqual(before);
    }
  });
  it('accept keeps free listing ACTIVE and stock intact, rejects other pending requests; completed retry cannot mutate twice', async () => {
    const f = await fixture(); const second = await exchanges.create(f.other.id, { productId: f.product.id, message: '' });
    await f.action('ACCEPTED'); expect(await f.current()).toMatchObject({ stock: 3, status: 'ACTIVE', listingType: 'FREE_EXCHANGE' });
    expect((await db.exchangeRequest.findUniqueOrThrow({ where: { id: second.id } })).status).toBe('REJECTED');
    await expect(f.action('ACCEPTED')).rejects.toMatchObject({ status: 409 });
    await expect(exchanges.transition(f.other.id, f.request.id, 'CANCELLED')).rejects.toMatchObject({ status: 403 });
    await f.action('COMPLETED'); const before = await f.current();
    await expect(f.action('COMPLETED')).rejects.toMatchObject({ status: 409 });
    expect(await f.current()).toEqual(before); expect(before).toMatchObject({ stock: 0, status: 'SOLD' });
    expect((await exchanges.list(f.requester.id, { page: 1, limit: 20 })).items[0].status).toBe('COMPLETED');
  });
  it('two requester accepts have exactly one winner and no partial rejection/stock mutation', async () => {
    const f = await fixture(); const second = await exchanges.create(f.other.id, { productId: f.product.id, message: '' });
    const results = await overlap('Listing', f.product.id, () => [f.action('ACCEPTED'), exchanges.transition(f.owner.id, second.id, 'ACCEPTED')]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    expect((await db.exchangeRequest.findMany({ where: { productId: f.product.id } })).map(r => r.status).sort()).toEqual(['ACCEPTED', 'REJECTED']);
    expect(await f.current()).toMatchObject({ stock: 3, status: 'ACTIVE' });
  });
  it('accept versus pending cancellation leaves exactly the winning transition committed', async () => {
    const f = await fixture(); const results = await overlap('ExchangeRequest', f.request.id, () => [f.action('ACCEPTED'), f.action('CANCELLED')]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    expect((await f.state()).status).toBe(results[0].status === 'fulfilled' ? 'ACCEPTED' : 'CANCELLED');
    expect(await f.current()).toMatchObject({ stock: 3, status: 'ACTIVE' });
  });
  it('two completions commit once; cancellation racing completion has exactly one winner', async () => {
    const f = await fixture('ACCEPTED'); const results = await overlap('Listing', f.product.id, () => [f.action('COMPLETED'), f.action('COMPLETED')]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    expect((await f.state()).status).toBe('COMPLETED'); expect(await f.current()).toMatchObject({ stock: 0, status: 'SOLD' });
    const g = await fixture('ACCEPTED');
    const concurrent = await overlap('Listing', g.product.id, () => [g.action('COMPLETED'), g.action('CANCELLED')]);
    expect(concurrent.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    const completed = concurrent[0].status === 'fulfilled';
    expect((await g.state()).status).toBe(completed ? 'COMPLETED' : 'CANCELLED');
    expect(await g.current()).toMatchObject({ stock: completed ? 0 : 3, status: completed ? 'SOLD' : 'ACTIVE' });
  });
  it.each(['ACCEPTED', 'COMPLETED'] as const)('%s versus authorized type/quantity edit preserves PR-2A guards', async next => {
    const f = await fixture(next === 'COMPLETED' ? 'ACCEPTED' : 'PENDING');
    // Edit is rejected by existing open-request guard before it can wait on a row lock.
    const results = await Promise.allSettled([f.action(next), listings.save(f.owner.id, { listingType: 'SALE', price: 100000 }, f.product.id)]);
    expect(results.map(r => r.status)).toEqual(['fulfilled', 'rejected']);
    expect(await f.current()).toMatchObject({ listingType: 'FREE_EXCHANGE', stock: next === 'COMPLETED' ? 0 : 3, status: next === 'COMPLETED' ? 'SOLD' : 'ACTIVE' });
    if (next === 'ACCEPTED') await expect(listings.save(f.owner.id, { stock: 4, expectedStock: 3 }, f.product.id)).rejects.toThrow('accepted exchange');
  });
  it('create versus type edit cannot leave a new request attached to SALE', async () => {
    const f = await fixture(); await f.action('CANCELLED');
    const results = await overlap('Listing', f.product.id, () => [exchanges.create(f.other.id, { productId: f.product.id, message: '' }), listings.save(f.owner.id, { listingType: 'SALE', price: 100000 }, f.product.id)]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    const product = await f.current(); const open = await db.exchangeRequest.count({ where: { productId: f.product.id, status: 'PENDING' } });
    expect(open).toBe(product.listingType === 'FREE_EXCHANGE' ? 1 : 0); expect(product.stock).toBe(3);
  });
  it('accept versus a pending listing metadata edit revalidates publication without a stale overwrite', async () => {
    const f = await fixture();
    const results = await overlap('Listing', f.product.id, () => [f.action('ACCEPTED'), listings.save(f.owner.id, { name: 'Edited fixture' }, f.product.id)]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    const product = await f.current();
    expect(product.stock).toBe(3); expect(product.listingType).toBe('FREE_EXCHANGE');
    expect((await f.state()).status).toBe(results[0].status === 'fulfilled' ? 'ACCEPTED' : 'PENDING');
    expect(product.status).toBe(results[0].status === 'fulfilled' ? 'ACTIVE' : 'PENDING');
  });
  it.each(['DRAFT', 'PENDING', 'REJECTED', 'SOLD'] as const)('refuses new requests and accept on %s without partial mutation', async status => {
    const f = await fixture(); await db.listing.update({ where: { id: f.product.id }, data: { status } });
    const before = await f.current(); const request = await f.state();
    await expect(exchanges.create(f.other.id, { productId: f.product.id, message: '' })).rejects.toMatchObject({ status: 404 });
    await expect(f.action('ACCEPTED')).rejects.toMatchObject({ status: 409 });
    expect(await f.current()).toEqual(before); expect(await f.state()).toEqual(request);
  });
  it('does not expose participant private fields or create SALE records', async () => {
    const f = await fixture(); const result = await exchanges.list(f.owner.id, { page: 1, limit: 20 });
    expect(result.items[0].requester).toEqual({ id: f.requester.id, name: f.requester.name });
    expect(result.items[0].product).toEqual({ name: f.product.name, sellerId: f.owner.id });
    expect((await exchanges.list(f.other.id, { page: 1, limit: 20 })).items).toEqual([]);
    expect(await db.order.count()).toBe(0); expect(await db.orderItem.count()).toBe(0); expect(await db.cartItem.count()).toBe(0);
  });
  it.each(['PENDING', 'ACCEPTED'] as const)('admin hide preserves %s history, stock and audit without automatic rejection', async status => {
    const f = await fixture(status); const before = await f.state();
    const actor = await db.user.create({ data: { email: `${randomUUID()}@example.test`, name: 'Admin fixture', role: 'ADMIN' } });
    await admin.moderate(f.product.id, { status: 'HIDDEN', reason: 'Fixture moderation' }, actor.id);
    expect(await f.state()).toEqual(before); expect(await f.current()).toMatchObject({ status: 'HIDDEN', stock: 3 });
    expect(await db.adminAuditLog.findFirstOrThrow({ where: { targetId: f.product.id } })).toMatchObject({ action: 'HIDE_LISTING', actorId: actor.id });
  });
  it.each(['ACCEPTED', 'COMPLETED'] as const)('%s races admin hide atomically without rejecting requests or stale stock writes', async next => {
    const f = await fixture(next === 'COMPLETED' ? 'ACCEPTED' : 'PENDING');
    const results = await overlap('Listing', f.product.id, () => [f.action(next), admin.moderate(f.product.id, { status: 'HIDDEN' })]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    const won = results[0].status === 'fulfilled';
    expect((await f.state()).status).toBe(won ? next : next === 'COMPLETED' ? 'ACCEPTED' : 'PENDING');
    expect(await f.current()).toMatchObject({ stock: won && next === 'COMPLETED' ? 0 : 3, status: won ? next === 'COMPLETED' ? 'SOLD' : 'ACTIVE' : 'HIDDEN' });
  });
});
