import { randomBytes, randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { buyerRequestDatabase } from './buyer-request-fixture.js';
import { syntheticCapturePolicy } from './sandbox-purchase-requests.module.js';
import { CONTACT_POLICY_VERSION } from '../src/modules/private-contact/consent-policy.js';
import { PurchaseAcceptanceService } from '../src/modules/purchase-requests/purchase-acceptance.service.js';
import { ContactCrypto } from '../src/modules/private-contact/contact-crypto.js';
import { PrivateContactStore } from '../src/modules/private-contact/private-contact.store.js';

describe.skipIf(!process.env.ORDER_TEST_DATABASE_URL)('PR-3A.2 atomic seller acceptance / full16 PostgreSQL', () => {
  let h: Awaited<ReturnType<typeof buyerRequestDatabase>>, acceptance: PurchaseAcceptanceService;
  beforeAll(async () => {
    h = await buyerRequestDatabase();
    acceptance = new PurchaseAcceptanceService(h.db, h.store, h.quotes, await syntheticCapturePolicy(), h.schema);
  }, 60000);
  afterAll(async () => { await h?.cleanup(); });
  async function ready(addressMode = false, base?: Awaited<ReturnType<typeof h.fixture>>, quantity = 1) {
    const f = base ?? await h.fixture();
    const address = addressMode ? await h.db.address.create({ data: { userId: f.actor.id, recipientName: 'Declared SELF', phone: '0900000000', address: 'Synthetic private street', provinceCode: '01', wardCode: '00001' } }) : null;
    const selection = address ? await h.service.stageBuyerSelection(f.actor, { name: '', phone: '' }, address.id) : f.selection;
    const request = await h.service.create(f.actor, { ...f.input, quantity, selectionId: selection.id, ...(address ? { deliveryAddressId: address.id } : {}) });
    const owner = { id: f.seller.id, role: f.seller.role };
    const handover = await h.quotes.stageSelection(owner, request.id, 'seller', { name: 'Synthetic seller', phone: '0900000001' });
    const quote = { expectedVersion: 1, expectedQuoteRevision: 0, deliveryMethod: 'SELLER_DELIVERY' as const, requiresDeliveryAddress: addressMode, shippingFee: 10000,
      collectionTerms: { collector: 'SELLER' as const, sellerAdvancesShipping: true as const, buyerPaysConfirmedTotal: true as const }, selectionId: handover.id,
      selectionVersion: handover.version, consentGiven: true as const, policyVersion: CONTACT_POLICY_VERSION };
    const q = await h.quotes.quote(owner, request.id, quote);
    const c = await h.quotes.confirm(f.actor, request.id, { expectedVersion: q.version, expectedQuoteRevision: q.quoteRevision, expectedQuoteFingerprint: q.quoteFingerprint!,
      expectedSelectionId: selection.id, expectedSelectionVersion: selection.version, confirmationGiven: true, policyVersion: CONTACT_POLICY_VERSION });
    return { ...f, request, owner, address, selection, handover, quote, q, c, dto: { expectedVersion: c.version, expectedQuoteRevision: c.quoteRevision, expectedQuoteFingerprint: c.quoteFingerprint! } };
  }
  type Ready = Awaited<ReturnType<typeof ready>>;
  const accept = (f: Ready) => acceptance.accept(f.owner, f.request.id, f.dto);
  async function unallocated(f: Ready, stock = 2) {
    expect((await h.db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(stock);
    expect(await h.db.order.count({ where: { purchaseRequestId: f.request.id } })).toBe(0);
    expect(await h.db.orderItem.count({ where: { productId: f.listing.id } })).toBe(0);
    expect(await h.db.transactionContactBinding.count({ where: { purchaseRequestId: f.request.id } })).toBe(0);
  }
  async function committed(f: Ready) {
    const orders = await h.db.order.findMany({ where: { purchaseRequestId: f.request.id }, include: { items: true } });
    expect(orders).toHaveLength(1); const order = orders[0]; expect(order.items).toHaveLength(1);
    expect(order).toMatchObject({ userId: f.actor.id, status: 'PREPARING', paymentMethod: 'COD', subtotal: 100000 * f.request.quantity, shipping: 10000, discountAmount: 0,
      total: 100000 * f.request.quantity + 10000, couponId: null, couponCode: null, addressId: f.address?.id ?? null });
    expect(order.items[0]).toMatchObject({ productId: f.listing.id, sellerId: f.owner.id, quantity: f.request.quantity, unitPrice: 100000, status: 'PREPARING' });
    const bindings = await h.db.transactionContactBinding.findMany({ where: { purchaseRequestId: f.request.id } });
    expect(bindings).toHaveLength(1); expect(bindings[0]).toMatchObject({ orderId: order.id, buyerSelectionId: f.selection.id, sellerSelectionId: f.handover.id, quoteRevision: 1 });
    const row = await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } }); expect(row.status).toBe('ACCEPTED'); expect(row.resolvedAt).not.toBeNull();
    for (const secret of ['0900000000', '0900000001', 'Synthetic private street', 'recipientName', 'phone', 'ciphertext', 'keyId']) expect(JSON.stringify(order.addressSnapshot)).not.toContain(secret);
    return order;
  }
  async function contender(f: Ready, quantity: number) {
    const other = await h.fixture();
    return ready(false, { ...other, seller: f.seller, category: f.category, listing: f.listing, input: { ...other.input, listingId: f.listing.id } }, quantity);
  }
  it('meeting acceptance commits exactly one PREPARING Order/Item/Binding, backend money and no fake Address', async () => {
    const f = await ready(); const response = await accept(f); const order = await committed(f);
    expect(response.order.id).toBe(order.id); expect((await h.db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(1);
    expect(await h.db.address.count({ where: { userId: f.actor.id } })).toBe(0);
    for (const secret of ['0900000000', '0900000001', 'ciphertext', 'keyId', 'consentEvents', 'addressSnapshot']) expect(JSON.stringify(response)).not.toContain(secret);
  });
  it('owned Address uses non-PII summary and exact confirmed shipping, not legacy 30000', async () => { const f = await ready(true); await accept(f); await committed(f); });
  it('parallel duplicate accepts and response-loss retry return the original resource without double stock decrement', async () => {
    const f = await ready(); const responses = await Promise.all([accept(f), accept(f)]); expect(responses[0]).toEqual(responses[1]);
    expect(await accept(f)).toEqual(responses[0]); await committed(f);
    expect((await h.db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(1);
  });
  it('two buyers compete for stock=1: one winner, one pending, one exact allocation', async () => {
    const f = await ready(); const g = await contender(f, 1); await h.db.listing.update({ where: { id: f.listing.id }, data: { stock: 1 } });
    const results = await Promise.allSettled([accept(f), accept(g)]); expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    const rows = await h.db.purchaseRequest.findMany({ where: { listingId: f.listing.id } }); expect(rows.map(r => r.status).sort()).toEqual(['ACCEPTED', 'PENDING']);
    const winner = rows.find(r => r.status === 'ACCEPTED')!;
    await committed(winner.id === f.request.id ? f : g);
    expect(await h.db.orderItem.count({ where: { productId: f.listing.id } })).toBe(1);
    expect((await h.db.listing.findUniqueOrThrow({ where: { id: f.listing.id } }))).toMatchObject({ stock: 0, status: 'RESERVED' });
  });
  it('mixed quantities contend for stock=2 without oversell or automatic rejection of other requests', async () => {
    const f = await ready(false, undefined, 2), g = await contender(f, 1), j = await contender(f, 1);
    await Promise.allSettled([accept(f), accept(g), accept(j)]);
    const items = await h.db.orderItem.findMany({ where: { productId: f.listing.id } }); expect(items.reduce((sum, i) => sum + i.quantity, 0)).toBe(2);
    expect((await h.db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(0);
    const rows = await h.db.purchaseRequest.findMany({ where: { listingId: f.listing.id } }); expect(rows.every(r => ['ACCEPTED', 'PENDING'].includes(r.status))).toBe(true);
    for (const r of rows.filter(r => r.status === 'ACCEPTED')) await committed([f, g, j].find(v => v.request.id === r.id)!);
  });
  it('cancel vs accept commits one terminal decision and corresponding complete allocation', async () => {
    const f = await ready(); await Promise.allSettled([h.service.cancel(f.actor, f.request.id), accept(f)]);
    const row = await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } });
    if (row.status === 'ACCEPTED') { await committed(f); expect((await h.db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(1); }
    else { expect(row.status).toBe('CANCELLED'); await unallocated(f); }
  });
  it('quote revision and stale confirmation independently fail closed', async () => {
    const f = await ready(); await h.quotes.quote(f.owner, f.request.id, { ...f.quote, expectedVersion: f.c.version, expectedQuoteRevision: 1, shippingFee: 20000 });
    await expect(accept(f)).rejects.toMatchObject({ status: 409 }); await unallocated(f);
    const row = await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } });
    await expect(acceptance.accept(f.owner, row.id, { expectedVersion: row.version, expectedQuoteRevision: row.quoteRevision, expectedQuoteFingerprint: row.quoteFingerprint! })).rejects.toMatchObject({ status: 409 });
    await unallocated(f);
  });
  it.each(['buyer', 'seller'] as const)('latest %s consent withdrawal denies allocation', async side => {
    const f = await ready(); const w = await h.quotes.withdraw(side === 'buyer' ? f.actor : f.owner, f.request.id, { expectedVersion: f.c.version, expectedQuoteRevision: 1, target: 'CONTACT' });
    await expect(acceptance.accept(f.owner, f.request.id, { ...f.dto, expectedVersion: w.version })).rejects.toMatchObject({ status: 409 }); await unallocated(f);
  });
  it('binding storage failure rolls back stock, Order, item and accepted state together', async () => {
    const f = await ready(); const spy = vi.spyOn(h.store, 'persistBinding').mockRejectedValueOnce(new Error('synthetic binding failure'));
    try { await expect(accept(f)).rejects.toThrow('could not be committed'); } finally { spy.mockRestore(); }
    await unallocated(f); expect((await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } })).status).toBe('PENDING');
  });
  it('deferred binding provenance constraint rejects at COMMIT and rolls all allocation back', async () => {
    const f = await ready(); const original = h.store.persistBinding.bind(h.store);
    let inserted = false;
    const spy = vi.spyOn(h.store, 'persistBinding').mockImplementationOnce(async (tx, actor, input) => {
      const binding = await original(tx, actor, input); inserted = true;
      // Financial/accepted CHECKs stay valid. The deferred constraint alone detects
      // that confirmedAt no longer equals the immutable confirmation event clock.
      const row = await tx.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } });
      await tx.purchaseRequest.update({ where: { id: f.request.id }, data: { confirmedAt: new Date(row.confirmedAt!.getTime() - 1) } });
      return binding;
    });
    try { await expect(accept(f)).rejects.toThrow('could not be committed'); } finally { spy.mockRestore(); }
    expect(inserted).toBe(true);
    await unallocated(f); expect((await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } })).status).toBe('PENDING');
  });
  it.each(['MISSING_KEY', 'AUTHENTICATION_FAILURE'] as const)('%s decrypt failure blocks acceptance without allocation or contact leakage', async mode => {
    const f = await ready();
    const keyId = mode === 'MISSING_KEY' ? 'synthetic-new-key' : 'synthetic-v1';
    const store = new PrivateContactStore(new ContactCrypto(new Map([[keyId, randomBytes(32)]]), keyId));
    const closed = new PurchaseAcceptanceService(h.db, store, h.quotes, await syntheticCapturePolicy(), h.schema);
    await expect(closed.accept(f.owner, f.request.id, f.dto)).rejects.toMatchObject({ status: 503 }); await unallocated(f);
    expect((await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } })).status).toBe('PENDING');
  });
  it('committed response-loss replay survives hidden listing, exhausted stock and passed original deadline', async () => {
    const f = await ready(); const first = await accept(f);
    await h.db.listing.update({ where: { id: f.listing.id }, data: { status: 'HIDDEN', stock: 0 } });
    // Age every request clock together, preserving accepted/confirmed/deadline CHECK constraints.
    await h.connection.query(`UPDATE "${h.schema}"."PurchaseRequest" SET "createdAt"="createdAt"-interval '49 hours',"expiresAt"="expiresAt"-interval '49 hours',"confirmedAt"="confirmedAt"-interval '49 hours',"resolvedAt"="resolvedAt"-interval '49 hours' WHERE id=$1`, [f.request.id]);
    expect(await acceptance.accept(f.owner, f.request.id, { expectedVersion: 1, expectedQuoteRevision: 0, expectedQuoteFingerprint: '0'.repeat(64) })).toEqual(first);
    await committed(f); expect((await h.db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(0);
  });
  it('no Order/Item/Binding is visible before commit; injected post-binding failure rolls everything back', async () => {
    const f = await ready(); const original = h.store.persistBinding.bind(h.store);
    const spy = vi.spyOn(h.store, 'persistBinding').mockImplementationOnce(async (...args) => {
      const value = await original(...args); expect(value.orderId).toBeDefined(); await unallocated(f); throw new Error('synthetic failure after binding');
    });
    try { await expect(accept(f)).rejects.toThrow('could not be committed'); } finally { spy.mockRestore(); }
    await unallocated(f);
  });
  it.each(['PRICE', 'HIDE', 'TYPE', 'STOCK', 'BUYER_SUSPEND', 'SELLER_SUSPEND', 'CATEGORY', 'ADDRESS', 'EXPIRY', 'QUOTE', 'CONFIRMATION', 'BUYER_WITHDRAW', 'SELLER_WITHDRAW', 'CANCEL'] as const)
  ('independent %s transaction blocks accept with proven PID; waited acceptance revalidates committed mutation', async mode => {
    const f = await ready(mode === 'ADDRESS'); const lock = new Client({ connectionString: h.connectionString }); await lock.connect();
    const table = mode === 'ADDRESS' ? 'Address' : mode.endsWith('SUSPEND') ? 'User' : mode === 'CATEGORY' ? 'Category' : ['EXPIRY', 'QUOTE', 'CONFIRMATION', 'BUYER_WITHDRAW', 'SELLER_WITHDRAW', 'CANCEL'].includes(mode) ? 'PurchaseRequest' : 'Listing';
    const id = table === 'Address' ? f.address!.id : table === 'User' ? mode === 'BUYER_SUSPEND' ? f.actor.id : f.owner.id : table === 'Category' ? f.category.id : table === 'PurchaseRequest' ? f.request.id : f.listing.id;
    let outcome: Promise<{ value: unknown } | { error: unknown }> | undefined;
    try {
      await lock.query('BEGIN'); await lock.query(`SELECT id FROM "${h.schema}"."${table}" WHERE id=$1 FOR UPDATE`, [id]);
      const pid = (await lock.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0].pid;
      outcome = accept(f).then(value => ({ value }), error => ({ error: error as unknown }));
      let waiter: number | undefined;
      for (let i = 0; i < 100; i++) {
        const { rows } = await h.connection.query<{ pid: number; blockers: number[] }>('SELECT pid,pg_blocking_pids(pid) blockers FROM pg_stat_activity WHERE application_name=$1 AND $2=ANY(pg_blocking_pids(pid))', [h.schema, pid]);
        if (rows.length) { waiter = rows[0].pid; expect(rows[0].blockers).toContain(pid); break; } await new Promise(resolve => setTimeout(resolve, 20));
      }
      expect(waiter).toBeDefined();
      if (mode.endsWith('WITHDRAW')) {
        const event = await h.db.transactionConsentEvent.findFirstOrThrow({ where: { purchaseRequestId: f.request.id, type: mode === 'BUYER_WITHDRAW' ? 'BUYER_REQUEST' : 'SELLER_HANDOVER' } });
        await lock.query(`INSERT INTO "${h.schema}"."TransactionConsentEvent"(id,"actorId","purchaseRequestId","selectionId",type,"predecessorId","quoteRevision","createdAt") VALUES ($1,$2,$3,$4,'WITHDRAWAL',$5,1,timezone('UTC',clock_timestamp()))`, [randomUUID(), event.actorId, event.purchaseRequestId, event.selectionId, event.id]);
        // Same writer protocol as withdraw(): event and confirmation/version CAS
        // commit together. An isolated raw append is not a valid writer transaction.
        await lock.query(`UPDATE "${h.schema}"."PurchaseRequest" SET version=version+1,"buyerConfirmedRevision"=NULL,"confirmedAt"=NULL WHERE id=$1 AND status='PENDING' AND version=$2`, [f.request.id, f.c.version]);
      } else {
        const patch = mode === 'PRICE' ? 'price=200000' : mode === 'HIDE' ? "status='HIDDEN'" : mode === 'TYPE' ? '"listingType"=\'FREE_EXCHANGE\',price=0' : mode === 'STOCK' ? 'stock=0' : mode.endsWith('SUSPEND') ? '"suspendedAt"=CURRENT_TIMESTAMP' : mode === 'CATEGORY' ? 'hidden=true' : mode === 'ADDRESS' ? "phone='0900000006'" : mode === 'QUOTE' ? '"quoteRevision"=2,"buyerConfirmedRevision"=NULL,"confirmedAt"=NULL' : mode === 'CONFIRMATION' ? '"buyerConfirmedRevision"=NULL,"confirmedAt"=NULL' : mode === 'CANCEL' ? "status='CANCELLED',\"resolvedAt\"=timezone('UTC',clock_timestamp())" : '"createdAt"=timezone(\'UTC\',CURRENT_TIMESTAMP)-interval \'49 hours\',"expiresAt"=timezone(\'UTC\',CURRENT_TIMESTAMP)-interval \'1 hour\'';
        await lock.query(`UPDATE "${h.schema}"."${table}" SET ${patch} WHERE id=$1`, [id]);
      }
      await lock.query('COMMIT'); expect(await outcome).toHaveProperty('error'); await unallocated(f, mode === 'STOCK' ? 0 : 2);
      if (mode === 'EXPIRY') expect((await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } })).status).toBe('EXPIRED');
    } finally { await lock.query('ROLLBACK'); await lock.end(); if (outcome) await outcome; }
  });
  it('foreign buyer/ADMIN and nonexistent resource deny indistinguishably; accepted corruption fails closed', async () => {
    const f = await ready(); const foreign = { id: f.outsider.id, role: 'ADMIN' as const };
    for (const actor of [f.actor, foreign]) {
      await expect(acceptance.accept(actor, f.request.id, f.dto)).rejects.toMatchObject({ status: 404 });
      await expect(acceptance.accept(actor, randomUUID(), f.dto)).rejects.toMatchObject({ status: 404 });
    }
    await unallocated(f);
    await h.db.purchaseRequest.update({ where: { id: f.request.id }, data: { status: 'ACCEPTED', resolvedAt: new Date() } });
    await expect(accept(f)).rejects.toMatchObject({ status: 409 }); await unallocated(f);
  });
  it('accepted request with Order but missing binding denies replay and never repairs history', async () => {
    const f = await ready();
    await h.db.order.create({ data: { userId: f.actor.id, purchaseRequestId: f.request.id, addressSnapshot: { model: 'MODEL_B' }, status: 'PREPARING', paymentMethod: 'COD', subtotal: 100000, shipping: 10000, total: 110000,
      items: { create: { productId: f.listing.id, sellerId: f.owner.id, productName: f.request.product.name, image: f.request.product.image, quantity: 1, unitPrice: 100000, status: 'PREPARING' } } } });
    await h.db.purchaseRequest.update({ where: { id: f.request.id }, data: { status: 'ACCEPTED', resolvedAt: new Date() } });
    await expect(accept(f)).rejects.toMatchObject({ status: 409 });
    expect(await h.db.order.count({ where: { purchaseRequestId: f.request.id } })).toBe(1); expect(await h.db.transactionContactBinding.count({ where: { purchaseRequestId: f.request.id } })).toBe(0);
    expect((await h.db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(2);
  });
  it('historical multi-seller discounted Order retains all snapshots during acceptance', async () => {
    const f = await ready(); const g = await h.fixture();
    const address = await h.db.address.create({ data: { userId: f.actor.id, recipientName: 'Legacy synthetic', phone: '0900000099', address: 'Legacy private' } });
    const historic = await h.db.order.create({ data: { userId: f.actor.id, addressId: address.id, addressSnapshot: { recipientName: 'Legacy synthetic', phone: '0900000099', address: 'Legacy private' },
      subtotal: 200000, shipping: 30000, discountAmount: 25000, total: 230000, couponCode: 'HISTORICAL', items: { create: [f, g].map(v => ({ productId: v.listing.id, sellerId: v.seller.id, productName: 'Legacy snapshot', image: '', quantity: 1, unitPrice: 100000 })) } }, include: { items: true } });
    await accept(f); await committed(f);
    expect(await h.db.order.findUniqueOrThrow({ where: { id: historic.id }, include: { items: true } })).toEqual(historic);
  });
});
