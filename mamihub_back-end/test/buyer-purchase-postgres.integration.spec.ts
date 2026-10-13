import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { buyerRequestDatabase } from './buyer-request-fixture.js';
import { PurchaseRequestsService } from '../src/modules/purchase-requests/purchase-requests.service.js';
import { consentDigest } from '../src/modules/private-contact/consent-policy.js';

describe.skipIf(!process.env.ORDER_TEST_DATABASE_URL)('Buyer purchase API - full16 SQL PostgreSQL', () => {
  let h: Awaited<ReturnType<typeof buyerRequestDatabase>>;
  beforeAll(async () => { h = await buyerRequestDatabase(); }, 60000);
  afterAll(async () => { await h?.cleanup(); });
  async function expire(id: string) {
    await h.connection.query(`UPDATE "${h.schema}"."PurchaseRequest" SET "createdAt"=timezone('UTC',CURRENT_TIMESTAMP)-interval '49 hours', "expiresAt"=timezone('UTC',CURRENT_TIMESTAMP)-interval '1 hour' WHERE id=$1`, [id]);
  }
  async function untouched(f: Awaited<ReturnType<typeof h.fixture>>) {
    expect(await h.db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).toMatchObject({ stock: f.listing.stock, status: 'ACTIVE' });
    expect(await h.db.order.count({ where: { userId: f.buyer.id } })).toBe(0);
    expect(await h.db.orderItem.count({ where: { productId: f.listing.id } })).toBe(0);
  }
  it('atomically creates snapshot, claim, SELF consent; stock/order/cart untouched; safe projection', async () => {
    const f = await h.fixture(); await h.db.cartItem.create({ data: { userId: f.buyer.id, productId: f.listing.id, quantity: 1 } });
    const row = await h.service.create(f.actor, f.input);
    expect(row).toMatchObject({ quantity: 1, unitPrice: 100000, status: 'PENDING', quoteRevision: 0, confirmationRequired: false });
    expect(row.expiresAt.getTime() - row.createdAt.getTime()).toBe(48 * 3600000);
    expect(await h.db.privateContactSelection.findUniqueOrThrow({ where: { id: f.selection.id } })).toMatchObject({ boundRequestId: row.id });
    const events = await h.db.transactionConsentEvent.findMany({ where: { purchaseRequestId: row.id } });
    expect(events).toHaveLength(1); expect(events[0]).toMatchObject({ actorId: f.actor.id, type: 'BUYER_REQUEST', recipientKind: 'SELF', contentDigest: consentDigest('BUYER_REQUEST'), quoteRevision: 0 });
    expect(events[0].createdAt >= row.createdAt).toBe(true); expect(await h.db.cartItem.count({ where: { userId: f.buyer.id } })).toBe(1); await untouched(f);
    for (const field of ['phone', 'ciphertext', 'nonce', 'keyId', 'selectionId', 'deliveryAddressId', 'contentDigest']) expect(JSON.stringify(row)).not.toContain(field);
  });
  it('same key replays lost response after listing change and cancellation without renewing TTL/evidence', async () => {
    const f = await h.fixture(); const row = await h.service.create(f.actor, f.input);
    await h.db.listing.update({ where: { id: f.listing.id }, data: { status: 'HIDDEN', price: 200000 } });
    expect(await h.service.create(f.actor, f.input)).toEqual(row); await h.service.cancel(f.actor, row.id);
    expect(await h.service.create(f.actor, f.input)).toMatchObject({ id: row.id, status: 'CANCELLED', expiresAt: row.expiresAt });
    expect(await h.db.transactionConsentEvent.count({ where: { purchaseRequestId: row.id } })).toBe(1);
  });
  it('different body or active different key conflicts; reconciliation reference is owned', async () => {
    const f = await h.fixture(); const row = await h.service.create(f.actor, f.input);
    await expect(h.service.create(f.actor, { ...f.input, quantity: 2 })).rejects.toMatchObject({ status: 409 });
    await expect(h.service.create(f.actor, { ...f.input, requestKey: randomUUID() })).rejects.toMatchObject({ response: { requestId: row.id }, status: 409 });
    expect(await h.db.purchaseRequest.count({ where: { buyerId: f.buyer.id } })).toBe(1); await untouched(f);
  });
  it('same-key concurrent create returns exactly one original request and evidence', async () => {
    const f = await h.fixture(); const rows = await Promise.all([h.service.create(f.actor, f.input), h.service.create(f.actor, f.input)]);
    expect(rows[0].id).toBe(rows[1].id); expect(await h.db.transactionConsentEvent.count({ where: { purchaseRequestId: rows[0].id } })).toBe(1); await untouched(f);
  });
  it('different keys concurrent create commits only one', async () => {
    const f = await h.fixture(); const results = await Promise.allSettled([f.input.requestKey, randomUUID()].map(requestKey => h.service.create(f.actor, { ...f.input, requestKey })));
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1); expect(results.filter(r => r.status === 'rejected')).toHaveLength(1);
    expect(await h.db.purchaseRequest.count({ where: { buyerId: f.buyer.id } })).toBe(1); await untouched(f);
  });
  it('many buyers on stock1 allowed, same buyer multiple listings of same seller allowed', async () => {
    const f = await h.fixture(); await h.db.listing.update({ where: { id: f.listing.id }, data: { stock: 1 } });
    const other = { id: f.outsider.id, role: f.outsider.role };
    const s = await h.service.stageBuyerSelection(other, { name: 'Other', phone: '0900000001', requiresDeliveryAddress: false });
    await Promise.all([h.service.create(f.actor, f.input), h.service.create(other, { ...f.input, requestKey: randomUUID(), selectionId: s.id })]);
    expect((await h.db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(1);
    const listing = await h.db.listing.create({ data: { ...f.listing, id: randomUUID(), slug: randomUUID() } });
    const s2 = await h.service.stageBuyerSelection(f.actor, { name: 'Buyer', phone: '0900000000', requiresDeliveryAddress: false });
    await h.service.create(f.actor, { ...f.input, listingId: listing.id, requestKey: randomUUID(), selectionId: s2.id });
    expect(await h.db.purchaseRequest.count({ where: { buyerId: f.buyer.id } })).toBe(2);
  });
  it.each([{ listingType: 'FREE_EXCHANGE' as const, price: 0 }, { status: 'HIDDEN' as const }, { status: 'PENDING' as const }, { allowCod: false }, { stock: 0 }, { deletedAt: new Date() }])('invalid listing %j rolls back all new records', async patch => {
    const f = await h.fixture(); await h.db.listing.update({ where: { id: f.listing.id }, data: patch }); await expect(h.service.create(f.actor, f.input)).rejects.toBeDefined();
    expect(await h.db.purchaseRequest.count({ where: { buyerId: f.buyer.id } })).toBe(0);
    expect((await h.db.privateContactSelection.findUniqueOrThrow({ where: { id: f.selection.id } })).boundRequestId).toBeNull();
    expect(await h.db.transactionConsentEvent.count({ where: { actorId: f.buyer.id } })).toBe(0);
  });
  it('self purchase/category/suspended participants/quantity fail closed', async () => {
    const f = await h.fixture(); await expect(h.service.create({ id: f.seller.id, role: f.seller.role }, f.input)).rejects.toMatchObject({ status: 400 });
    for (const quantity of [0, 100, 1.5, 3]) await expect(h.service.create(f.actor, { ...f.input, quantity })).rejects.toBeDefined();
    await h.db.category.update({ where: { id: f.category.id }, data: { hidden: true } }); await expect(h.service.create(f.actor, f.input)).rejects.toBeDefined();
    await h.db.category.update({ where: { id: f.category.id }, data: { hidden: false } });
    for (const id of [f.seller.id, f.buyer.id]) { await h.db.user.update({ where: { id }, data: { suspendedAt: new Date() } }); await expect(h.service.create(f.actor, f.input)).rejects.toBeDefined(); await h.db.user.update({ where: { id }, data: { suspendedAt: null } }); }
    expect(await h.db.purchaseRequest.count({ where: { buyerId: f.buyer.id } })).toBe(0);
  });
  it('foreign selection denied; concurrent selection reuse across listings only commits once', async () => {
    const f = await h.fixture(); await expect(h.service.create({ id: f.outsider.id, role: f.outsider.role }, f.input)).rejects.toMatchObject({ status: 404 });
    const listing = await h.db.listing.create({ data: { ...f.listing, id: randomUUID(), slug: randomUUID() } });
    const results = await Promise.allSettled([f.listing.id, listing.id].map(listingId => h.service.create(f.actor, { ...f.input, listingId, requestKey: randomUUID() })));
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    expect(await h.db.purchaseRequest.count({ where: { buyerId: f.buyer.id } })).toBe(1); expect(await h.db.transactionConsentEvent.count({ where: { actorId: f.actor.id } })).toBe(1);
  });
  it('consent failure rolls back request and claim', async () => {
    const f = await h.fixture(); const spy = vi.spyOn(h.store, 'recordConsent').mockRejectedValueOnce(new Error('synthetic failure'));
    await expect(h.service.create(f.actor, f.input)).rejects.toThrow('could not be committed'); spy.mockRestore();
    expect(await h.db.purchaseRequest.count({ where: { buyerId: f.buyer.id } })).toBe(0); expect((await h.db.privateContactSelection.findUniqueOrThrow({ where: { id: f.selection.id } })).boundRequestId).toBeNull(); await untouched(f);
  });
  it('effective expiry read does not mutate; fresh key expires stale pending; cancel expires without restock', async () => {
    const f = await h.fixture(); const row = await h.service.create(f.actor, f.input); await expire(row.id);
    expect(await h.service.detail(f.actor, row.id)).toMatchObject({ status: 'EXPIRED', actions: { cancel: false } }); expect((await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } })).status).toBe('PENDING');
    const s = await h.service.stageBuyerSelection(f.actor, { name: 'Buyer', phone: '0900000000', requiresDeliveryAddress: false });
    const next = await h.service.create(f.actor, { ...f.input, requestKey: randomUUID(), selectionId: s.id }); expect(next.id).not.toBe(row.id);
    expect((await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } })).status).toBe('EXPIRED'); expect(await h.service.create(f.actor, f.input)).toMatchObject({ id: row.id, status: 'EXPIRED' });
    await expire(next.id); expect(await h.service.cancel(f.actor, next.id)).toMatchObject({ status: 'EXPIRED' }); await untouched(f);
  });
  it('own-only cancel and concurrent cancel change version once; ADMIN does not bypass', async () => {
    const f = await h.fixture(); const row = await h.service.create(f.actor, f.input); const other = { id: f.outsider.id, role: 'ADMIN' as const };
    await expect(h.service.detail(other, row.id)).rejects.toMatchObject({ status: 404 }); await expect(h.service.cancel(other, row.id)).rejects.toMatchObject({ status: 404 });
    await Promise.all([h.service.cancel(f.actor, row.id), h.service.cancel(f.actor, row.id)]);
    expect(await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } })).toMatchObject({ status: 'CANCELLED', version: 2 }); await untouched(f);
  });
  it('unpublished policy denies staging/create', async () => {
    const f = await h.fixture(); const closed = new PurchaseRequestsService(h.db, h.store, undefined, h.schema);
    await expect(closed.create(f.actor, f.input)).rejects.toMatchObject({ status: 503 }); await expect(closed.stageBuyerSelection(f.actor, { name: 'Buyer', phone: '0900000000', requiresDeliveryAddress: false })).rejects.toMatchObject({ status: 503 });
  });
  it('active allocated legacy order blocks duplicate intent; delivered history does not', async () => {
    const f = await h.fixture(); const address = await h.db.address.create({ data: { userId: f.buyer.id, recipientName: 'Synthetic', phone: '0900000000', address: 'Synthetic' } });
    const order = await h.db.order.create({ data: { userId: f.buyer.id, addressId: address.id, addressSnapshot: {}, subtotal: 100000, shipping: 0, total: 100000,
      items: { create: { productId: f.listing.id, sellerId: f.seller.id, productName: 'Synthetic', image: '', quantity: 1, unitPrice: 100000 } } }, include: { items: true } });
    await expect(h.service.create(f.actor, f.input)).rejects.toMatchObject({ status: 409 });
    await h.db.orderItem.update({ where: { id: order.items[0].id }, data: { status: 'DELIVERED' } });
    expect(await h.service.create(f.actor, f.input)).toMatchObject({ status: 'PENDING' });
    expect(await h.db.order.findUniqueOrThrow({ where: { id: order.id } })).toMatchObject({ subtotal: 100000, total: 100000 });
  });
  it('REJECTED terminal cannot be cancelled; fresh intent after cancellation requires a fresh selection', async () => {
    const f = await h.fixture(); const row = await h.service.create(f.actor, f.input);
    await h.db.purchaseRequest.update({ where: { id: row.id }, data: { status: 'REJECTED', resolvedAt: new Date() } });
    await expect(h.service.cancel(f.actor, row.id)).rejects.toMatchObject({ status: 409 });
    await expect(h.service.create(f.actor, { ...f.input, requestKey: randomUUID() })).rejects.toMatchObject({ status: 409 });
    expect(await h.db.purchaseRequest.count({ where: { buyerId: f.buyer.id } })).toBe(1);
  });
  it('expiry/cancel/create race leaves one terminal old row and at most one new pending intent', async () => {
    const f = await h.fixture(); const row = await h.service.create(f.actor, f.input); await expire(row.id);
    const selection = await h.service.stageBuyerSelection(f.actor, { name: 'Buyer', phone: '0900000000', requiresDeliveryAddress: false });
    const results = await Promise.allSettled([h.service.cancel(f.actor, row.id), h.service.create(f.actor, { ...f.input, requestKey: randomUUID(), selectionId: selection.id })]);
    expect(results.every(result => result.status === 'fulfilled')).toBe(true);
    expect((await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } })).status).toBe('EXPIRED');
    expect(await h.db.purchaseRequest.count({ where: { buyerId: f.buyer.id, status: 'PENDING' } })).toBe(1); await untouched(f);
  });
  it('owned address selection frozen; changed/foreign address denied', async () => {
    const f = await h.fixture(); const a = await h.db.address.create({ data: { userId: f.buyer.id, recipientName: 'Declared SELF', phone: '0900000000', address: 'Synthetic street', provinceCode: '01', wardCode: '00001' } });
    const s = await h.service.stageBuyerSelection(f.actor, { name: '', phone: '' }, a.id);
    await expect(h.service.stageBuyerSelection({ id: f.outsider.id, role: 'USER' }, { name: '', phone: '' }, a.id)).rejects.toMatchObject({ status: 404 });
    await h.db.address.update({ where: { id: a.id }, data: { phone: '0900000001' } }); await expect(h.service.create(f.actor, { ...f.input, selectionId: s.id, deliveryAddressId: a.id })).rejects.toMatchObject({ status: 409 });
    await h.db.address.update({ where: { id: a.id }, data: { phone: '0900000000' } });
    const row = await h.service.create(f.actor, { ...f.input, selectionId: s.id, deliveryAddressId: a.id }); expect(row.deliveryArea).toEqual({ provinceCode: '01', wardCode: '00001' }); expect(JSON.stringify(row)).not.toContain(a.address);
  });
  it.each(['Listing', 'Category', 'User'] as const)('forced independent %s wait observes moderation before commit', async table => {
    const f = await h.fixture(); const id = table === 'Listing' ? f.listing.id : table === 'Category' ? f.category.id : f.seller.id;
    const lock = new Client({ connectionString: h.connectionString }); await lock.connect();
    try {
      await lock.query('BEGIN'); await lock.query(`SELECT id FROM "${h.schema}"."${table}" WHERE id=$1 FOR UPDATE`, [id]);
      const holderPid = (await lock.query('SELECT pg_backend_pid() AS pid')).rows[0].pid as number;
      const result = h.service.create(f.actor, f.input).then(value => ({ value }), error => ({ error: error as Error })); let observed = false;
      for (let i = 0; i < 100; i++) { const { rows } = await h.connection.query('SELECT count(*)::int AS n FROM pg_stat_activity WHERE application_name=$1 AND wait_event_type=\'Lock\' AND $2=ANY(pg_blocking_pids(pid))', [h.schema, holderPid]);
        if (rows[0].n > 0) { observed = true; break; } await new Promise(resolve => setTimeout(resolve, 20)); }
      expect(observed).toBe(true);
      const patch = table === 'Listing' ? 'status=\'HIDDEN\'' : table === 'Category' ? 'hidden=true' : '"suspendedAt"=CURRENT_TIMESTAMP';
      await lock.query(`UPDATE "${h.schema}"."${table}" SET ${patch} WHERE id=$1`, [id]); await lock.query('COMMIT');
      expect(await result).toHaveProperty('error'); expect(await h.db.purchaseRequest.count({ where: { buyerId: f.buyer.id } })).toBe(0);
      expect((await h.db.privateContactSelection.findUniqueOrThrow({ where: { id: f.selection.id } })).boundRequestId).toBeNull();
    } finally { await lock.query('ROLLBACK'); await lock.end(); }
  });
  it.each(['PRICE', 'STOCK', 'TYPE'] as const)('forced Listing %s edit revalidates snapshot/eligibility after actual lock wait', async mode => {
    const f = await h.fixture(); const lock = new Client({ connectionString: h.connectionString }); await lock.connect();
    try {
      await lock.query('BEGIN'); await lock.query(`SELECT id FROM "${h.schema}"."Listing" WHERE id=$1 FOR UPDATE`, [f.listing.id]);
      const pid = (await lock.query('SELECT pg_backend_pid() AS pid')).rows[0].pid as number;
      const result = h.service.create(f.actor, f.input).then(value => ({ value }), error => ({ error: error as Error }));
      let observed = false;
      for (let i = 0; i < 100; i++) {
        const { rows } = await h.connection.query('SELECT count(*)::int AS n FROM pg_stat_activity WHERE application_name=$1 AND $2=ANY(pg_blocking_pids(pid))', [h.schema, pid]);
        if (rows[0].n > 0) { observed = true; break; } await new Promise(resolve => setTimeout(resolve, 20));
      }
      expect(observed).toBe(true);
      const patch = mode === 'PRICE' ? 'price=200000' : mode === 'STOCK' ? 'stock=0' : '"listingType"=\'FREE_EXCHANGE\',price=0';
      await lock.query(`UPDATE "${h.schema}"."Listing" SET ${patch} WHERE id=$1`, [f.listing.id]);
      const beforeCommit = (await lock.query("SELECT timezone('UTC',clock_timestamp())::timestamp(3) AS now")).rows[0].now as Date;
      await lock.query('COMMIT'); const outcome = await result;
      if (mode === 'PRICE') { expect(outcome).toHaveProperty('value'); if ('value' in outcome) { expect(outcome.value.unitPrice).toBe(200000); expect(outcome.value.createdAt >= beforeCommit).toBe(true); } }
      else { expect(outcome).toHaveProperty('error'); expect(await h.db.purchaseRequest.count({ where: { buyerId: f.buyer.id } })).toBe(0); }
      expect(await h.db.orderItem.count({ where: { productId: f.listing.id } })).toBe(0);
    } finally { await lock.query('ROLLBACK'); await lock.end(); }
  });
});
