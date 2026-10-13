import { Client } from 'pg';
import { buyerRequestDatabase } from './buyer-request-fixture.js';
import { CONTACT_POLICY_VERSION } from '../src/modules/private-contact/consent-policy.js';
import { PurchaseQuotesService } from '../src/modules/purchase-requests/purchase-quotes.service.js';

describe.skipIf(!process.env.ORDER_TEST_DATABASE_URL)('Seller quotes/confirm/withdraw - full16 PostgreSQL', () => {
  let h: Awaited<ReturnType<typeof buyerRequestDatabase>>;
  beforeAll(async () => { h = await buyerRequestDatabase(); }, 60000);
  afterAll(async () => { await h?.cleanup(); });
  async function fixture(addressMode = false) {
    const original = await h.fixture();
    const address = addressMode ? await h.db.address.create({ data: { userId: original.actor.id, recipientName: 'Declared SELF', phone: '0900000000', address: 'Synthetic private street' } }) : null;
    const selection = address ? await h.service.stageBuyerSelection(original.actor, { name: '', phone: '' }, address.id) : original.selection;
    const f = { ...original, address, selection, input: { ...original.input, selectionId: selection.id, ...(address ? { deliveryAddressId: address.id } : {}) } };
    const request = await h.service.create(f.actor, f.input);
    const owner = { id: f.seller.id, role: f.seller.role };
    const handover = await h.quotes.stageSelection(owner, request.id, 'seller', { name: 'Synthetic seller', phone: '0900000001', instructions: 'Necessary handover' });
    const quote = { expectedVersion: 1, expectedQuoteRevision: 0, deliveryMethod: 'SELLER_DELIVERY' as const, requiresDeliveryAddress: addressMode, shippingFee: 10000,
      collectionTerms: { collector: 'SELLER' as const, sellerAdvancesShipping: true as const, buyerPaysConfirmedTotal: true as const }, selectionId: handover.id,
      selectionVersion: handover.version, consentGiven: true as const, policyVersion: CONTACT_POLICY_VERSION };
    return { ...f, request, owner, handover, quote };
  }
  async function quoted(addressMode = false) { const f = await fixture(addressMode); const q = await h.quotes.quote(f.owner, f.request.id, f.quote); return { ...f, q }; }
  function confirmation(f: Awaited<ReturnType<typeof quoted>>) {
    return { expectedVersion: f.q.version, expectedQuoteRevision: f.q.quoteRevision, expectedQuoteFingerprint: f.q.quoteFingerprint!,
      expectedSelectionId: f.selection.id, expectedSelectionVersion: f.selection.version, confirmationGiven: true as const, policyVersion: CONTACT_POLICY_VERSION };
  }
  async function untouched(f: Awaited<ReturnType<typeof fixture>>) {
    expect((await h.db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(2);
    expect(await h.db.order.count({ where: { userId: f.buyer.id } })).toBe(0);
    expect(await h.db.orderItem.count({ where: { productId: f.listing.id } })).toBe(0);
    expect(await h.db.transactionContactBinding.count({ where: { purchaseRequestId: f.request.id } })).toBe(0);
  }
  async function expire(id: string) {
    await h.connection.query(`UPDATE "${h.schema}"."PurchaseRequest" SET "createdAt"=timezone('UTC',CURRENT_TIMESTAMP)-interval '49 hours',"expiresAt"=timezone('UTC',CURRENT_TIMESTAMP)-interval '1 hour' WHERE id=$1`, [id]);
  }
  it('quote+seller evidence and confirmation commit atomically with exact event time; immutable TTL and no allocation', async () => {
    const f = await quoted(); expect(f.q).toMatchObject({ quoteRevision: 1, version: 2, buyerConfirmed: false, quote: { subtotal: 100000, total: 110000, discountAmount: 0 } });
    const confirmed = await h.quotes.confirm(f.actor, f.request.id, confirmation(f)); expect(confirmed.buyerConfirmed).toBe(true);
    const row = await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } });
    const events = await h.db.transactionConsentEvent.findMany({ where: { purchaseRequestId: row.id } });
    expect(events.map(e => e.type).sort()).toEqual(['BUYER_CONFIRMATION', 'BUYER_REQUEST', 'SELLER_HANDOVER']);
    const event = events.find(e => e.type === 'BUYER_CONFIRMATION')!;
    expect(row.confirmedAt).toEqual(event.createdAt); expect(event.predecessorId).toBe(events.find(e => e.type === 'BUYER_REQUEST')!.id);
    expect(row.expiresAt).toEqual(f.request.expiresAt); expect(row.createdAt).toEqual(f.request.createdAt); await untouched(f);
  });
  it('unchanged quote/confirm response-loss replay creates no duplicate revision or events', async () => {
    const f = await quoted(); expect(await h.quotes.quote(f.owner, f.request.id, f.quote)).toEqual(f.q);
    const input = confirmation(f); const c = await h.quotes.confirm(f.actor, f.request.id, input);
    expect(await h.quotes.confirm(f.actor, f.request.id, input)).toEqual(c);
    expect(await h.db.transactionConsentEvent.count({ where: { purchaseRequestId: f.request.id } })).toBe(3); await untouched(f);
  });
  it('material fee revision invalidates confirmation and old fingerprint fails; fresh confirmation succeeds', async () => {
    const f = await quoted(); const c = await h.quotes.confirm(f.actor, f.request.id, confirmation(f));
    const next = await h.quotes.quote(f.owner, f.request.id, { ...f.quote, expectedVersion: c.version, expectedQuoteRevision: 1, shippingFee: 20000 });
    expect(next).toMatchObject({ quoteRevision: 2, buyerConfirmed: false });
    await expect(h.quotes.confirm(f.actor, f.request.id, confirmation(f))).rejects.toMatchObject({ status: 409 });
    await h.quotes.confirm(f.actor, f.request.id, { ...confirmation(f), expectedVersion: next.version, expectedQuoteRevision: 2, expectedQuoteFingerprint: next.quoteFingerprint! });
    expect((await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } })).buyerConfirmedRevision).toBe(2); await untouched(f);
  });
  it('quote consent failure rolls back commercial revision and selection claim', async () => {
    const f = await fixture(); const spy = vi.spyOn(h.store, 'recordConsent').mockRejectedValueOnce(new Error('synthetic storage failure'));
    await expect(h.quotes.quote(f.owner, f.request.id, f.quote)).rejects.toThrow('could not be committed'); spy.mockRestore();
    expect(await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } })).toMatchObject({ quoteRevision: 0, version: 1, quoteFingerprint: null });
    expect((await h.db.privateContactSelection.findUniqueOrThrow({ where: { id: f.handover.id } })).boundRequestId).toBeNull();
    expect(await h.db.transactionConsentEvent.count({ where: { purchaseRequestId: f.request.id } })).toBe(1); await untouched(f);
  });
  it('confirmation write failure rolls back append-only event', async () => {
    const f = await quoted(); const spy = vi.spyOn(h.db, '$transaction');
    // Inject only the final Request write failure inside the real transaction; no weakened SQL/assertions.
    const update = vi.spyOn(h.store, 'recordConsent').mockImplementationOnce(async (tx, actor, req, selection, type, predecessor) => {
      const actual = await tx.transactionConsentEvent.create({ data: { actorId: actor.id, purchaseRequestId: req, selectionId: selection, type,
        predecessorId: predecessor, policyVersion: CONTACT_POLICY_VERSION, contentDigest: 'da8e6047a9352add495d7233d4e41fd09f07970644c59257323c44080917eb7c', recipientKind: 'SELF', quoteRevision: 1, termsFingerprint: f.q.quoteFingerprint } });
      expect(actual.type).toBe('BUYER_CONFIRMATION'); throw new Error('synthetic post-event failure');
    });
    await expect(h.quotes.confirm(f.actor, f.request.id, confirmation(f))).rejects.toThrow('could not be committed'); update.mockRestore(); spy.mockRestore();
    expect(await h.db.transactionConsentEvent.count({ where: { purchaseRequestId: f.request.id, type: 'BUYER_CONFIRMATION' } })).toBe(0);
    expect((await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } })).confirmedAt).toBeNull();
  });
  it('seller selection replacement requires new immutable version, new consent and buyer confirmation', async () => {
    const f = await quoted(); const c = await h.quotes.confirm(f.actor, f.request.id, confirmation(f));
    const s = await h.quotes.stageSelection(f.owner, f.request.id, 'seller', { name: 'Seller new handover', phone: '0900000002' }); expect(s.version).toBe(2);
    const q = await h.quotes.quote(f.owner, f.request.id, { ...f.quote, selectionId: s.id, selectionVersion: s.version, expectedVersion: c.version, expectedQuoteRevision: 1 });
    expect(q).toMatchObject({ quoteRevision: 2, buyerConfirmed: false });
    await expect(h.quotes.confirm(f.actor, f.request.id, confirmation(f))).rejects.toMatchObject({ status: 409 }); await untouched(f);
  });
  it('buyer replacement invalidates quote evidence; seller must consent latest revision before reconfirm', async () => {
    const f = await quoted(); const c = await h.quotes.confirm(f.actor, f.request.id, confirmation(f));
    const s = await h.quotes.stageSelection(f.actor, f.request.id, 'buyer', { name: 'Own changed contact', phone: '0900000003', requiresDeliveryAddress: false });
    const body = { expectedVersion: c.version, expectedQuoteRevision: 1, selectionId: s.id, selectionVersion: s.version,
      recipientKind: 'SELF' as const, selfDeclared: true as const, consentGiven: true as const, policyVersion: CONTACT_POLICY_VERSION };
    const changed = await h.quotes.replaceBuyerSelection(f.actor, f.request.id, body); expect(changed).toMatchObject({ quoteRevision: 2, buyerConfirmed: false });
    expect(await h.quotes.replaceBuyerSelection(f.actor, f.request.id, body)).toEqual(changed);
    await expect(h.quotes.confirm(f.actor, f.request.id, { ...confirmation(f), expectedVersion: changed.version, expectedQuoteRevision: 2, expectedQuoteFingerprint: changed.quoteFingerprint!, expectedSelectionId: s.id, expectedSelectionVersion: s.version })).rejects.toMatchObject({ status: 409 });
    const latest = await h.quotes.quote(f.owner, f.request.id, { ...f.quote, expectedVersion: changed.version, expectedQuoteRevision: 2 });
    const confirmed = await h.quotes.confirm(f.actor, f.request.id, { ...confirmation(f), expectedVersion: latest.version, expectedQuoteRevision: latest.quoteRevision, expectedQuoteFingerprint: latest.quoteFingerprint!, expectedSelectionId: s.id, expectedSelectionVersion: s.version });
    expect(confirmed.buyerConfirmed).toBe(true); await untouched(f);
  });
  it.each(['buyer', 'seller'] as const)('own %s contact withdrawal is append-only, replay safe and never cancels/restocks', async side => {
    const f = await quoted(); const c = await h.quotes.confirm(f.actor, f.request.id, confirmation(f)); const actor = side === 'buyer' ? f.actor : f.owner;
    const dto = { expectedVersion: c.version, expectedQuoteRevision: 1, target: 'CONTACT' as const };
    const w = await h.quotes.withdraw(actor, f.request.id, dto); expect(w).toMatchObject({ status: 'PENDING', buyerConfirmed: false });
    expect(await h.quotes.withdraw(actor, f.request.id, dto)).toEqual(w);
    expect(await h.db.transactionConsentEvent.count({ where: { purchaseRequestId: f.request.id, type: 'WITHDRAWAL' } })).toBe(1);
    const row = await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } }); await expect(h.db.$transaction(tx => h.quotes.confirmationEvidence(tx, row))).rejects.toMatchObject({ status: 409 });
    await expect(h.quotes.confirm(f.actor, f.request.id, { ...confirmation(f), expectedVersion: w.version })).rejects.toMatchObject({ status: 409 }); await untouched(f);
  });
  it('buyer can withdraw only own confirmation and reaffirm unchanged quote without duplicate contact events', async () => {
    const f = await quoted(); const c = await h.quotes.confirm(f.actor, f.request.id, confirmation(f));
    await expect(h.quotes.withdraw(f.owner, f.request.id, { expectedVersion: c.version, expectedQuoteRevision: 1, target: 'CONFIRMATION' })).rejects.toMatchObject({ status: 400 });
    const w = await h.quotes.withdraw(f.actor, f.request.id, { expectedVersion: c.version, expectedQuoteRevision: 1, target: 'CONFIRMATION' });
    const invalid = await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } });
    await expect(h.db.$transaction(tx => h.quotes.confirmationEvidence(tx, invalid))).rejects.toMatchObject({ status: 409 });
    expect((await h.quotes.confirm(f.actor, f.request.id, { ...confirmation(f), expectedVersion: w.version })).buyerConfirmed).toBe(true);
    expect(await h.db.transactionConsentEvent.count({ where: { purchaseRequestId: f.request.id, type: 'BUYER_REQUEST' } })).toBe(1); await untouched(f);
  });
  it('foreign seller/buyer/ADMIN cannot list/detail/mutate/stage another participant evidence', async () => {
    const f = await quoted(); const actor = { id: f.outsider.id, role: 'ADMIN' as const };
    expect((await h.quotes.sellerList(actor)).items).toEqual([]);
    for (const action of [() => h.quotes.detail(actor, f.request.id, 'seller'), () => h.quotes.quote(actor, f.request.id, f.quote),
      () => h.quotes.confirm(actor, f.request.id, confirmation(f)), () => h.quotes.withdraw(actor, f.request.id, { expectedVersion: f.q.version, expectedQuoteRevision: 1, target: 'CONTACT' })]) await expect(action()).rejects.toMatchObject({ status: 404 });
    await expect(h.quotes.quote(f.owner, f.request.id, { ...f.quote, selectionId: f.selection.id })).rejects.toMatchObject({ status: 404 }); await untouched(f);
  });
  it('seller reject replay once; buyer cancel/reject concurrent produce one terminal state', async () => {
    const f = await fixture(); const dto = { expectedVersion: 1, expectedQuoteRevision: 0 };
    const results = await Promise.allSettled([h.quotes.reject(f.owner, f.request.id, dto), h.service.cancel(f.actor, f.request.id)]);
    expect(results.some(r => r.status === 'fulfilled')).toBe(true); const row = await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } });
    expect(['REJECTED', 'CANCELLED']).toContain(row.status); expect(row.version).toBe(2);
    if (row.status === 'REJECTED') expect((await h.quotes.reject(f.owner, row.id, dto)).status).toBe('REJECTED'); await untouched(f);
  });
  it('unchanged quote concurrent replay records exactly one seller consent', async () => {
    const f = await fixture(); const rows = await Promise.all([h.quotes.quote(f.owner, f.request.id, f.quote), h.quotes.quote(f.owner, f.request.id, f.quote)]);
    expect(rows[0].quoteRevision).toBe(1); expect(rows[0]).toEqual(rows[1]); expect(await h.db.transactionConsentEvent.count({ where: { purchaseRequestId: f.request.id, type: 'SELLER_HANDOVER' } })).toBe(1);
  });
  it('different concurrent quotes commit one coherent revision/evidence', async () => {
    const f = await fixture(); const results = await Promise.allSettled([10000, 20000].map(shippingFee => h.quotes.quote(f.owner, f.request.id, { ...f.quote, shippingFee })));
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1); expect(await h.db.transactionConsentEvent.count({ where: { purchaseRequestId: f.request.id, type: 'SELLER_HANDOVER' } })).toBe(1); await untouched(f);
  });
  it.each(['CONFIRM', 'CANCEL', 'REJECT'] as const)('quote vs %s never leaves stale confirmation or partial event', async action => {
    const f = await quoted(); const other = action === 'CONFIRM' ? h.quotes.confirm(f.actor, f.request.id, confirmation(f)) : action === 'CANCEL' ? h.service.cancel(f.actor, f.request.id)
      : h.quotes.reject(f.owner, f.request.id, { expectedVersion: f.q.version, expectedQuoteRevision: 1 });
    await Promise.allSettled([h.quotes.quote(f.owner, f.request.id, { ...f.quote, expectedVersion: f.q.version, expectedQuoteRevision: 1, shippingFee: 20000 }), other]);
    const row = await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } });
    if (row.buyerConfirmedRevision !== null) expect(row.buyerConfirmedRevision).toBe(row.quoteRevision);
    const seller = await h.db.transactionConsentEvent.findFirstOrThrow({ where: { purchaseRequestId: row.id, type: 'SELLER_HANDOVER' }, orderBy: { quoteRevision: 'desc' } });
    expect(seller.quoteRevision).toBe(row.quoteRevision); expect(seller.termsFingerprint).toBe(row.quoteFingerprint); await untouched(f);
  });
  it('confirmation vs seller withdrawal ends invalid, no future acceptance preconditions', async () => {
    const f = await quoted(); await Promise.allSettled([h.quotes.confirm(f.actor, f.request.id, confirmation(f)), h.quotes.withdraw(f.owner, f.request.id, { expectedVersion: f.q.version, expectedQuoteRevision: 1, target: 'CONTACT' })]);
    const row = await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } });
    // If confirmation won first, stale withdrawal must reconcile with the new version before it can apply.
    if (row.confirmedAt) await h.quotes.withdraw(f.owner, row.id, { expectedVersion: row.version, expectedQuoteRevision: row.quoteRevision, target: 'CONTACT' });
    const final = await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } }); expect(final.confirmedAt).toBeNull();
    await expect(h.db.$transaction(tx => h.quotes.confirmationEvidence(tx, final))).rejects.toMatchObject({ status: 409 }); await untouched(f);
  });
  it('confirmation vs buyer replacement cannot retain old contact confirmation', async () => {
    const f = await quoted(); const s = await h.quotes.stageSelection(f.actor, f.request.id, 'buyer', { name: 'New own contact', phone: '0900000004', requiresDeliveryAddress: false });
    const body = { expectedVersion: f.q.version, expectedQuoteRevision: 1, selectionId: s.id, selectionVersion: s.version,
      recipientKind: 'SELF' as const, selfDeclared: true as const, consentGiven: true as const, policyVersion: CONTACT_POLICY_VERSION };
    await Promise.allSettled([h.quotes.confirm(f.actor, f.request.id, confirmation(f)), h.quotes.replaceBuyerSelection(f.actor, f.request.id, body)]);
    let row = await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } });
    if (row.confirmedAt) await h.quotes.replaceBuyerSelection(f.actor, row.id, { ...body, expectedVersion: row.version });
    row = await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } }); expect(row.confirmedAt).toBeNull(); expect(row.quoteRevision).toBe(2); await untouched(f);
  });
  it.each(['QUOTE', 'CONFIRM', 'REJECT', 'WITHDRAW'] as const)('overdue %s CAS expires request but writes no consent/order/stock', async action => {
    const f = await quoted(); await expire(f.request.id); const before = await h.db.transactionConsentEvent.count({ where: { purchaseRequestId: f.request.id } });
    const operation = action === 'QUOTE' ? () => h.quotes.quote(f.owner, f.request.id, f.quote) : action === 'CONFIRM' ? () => h.quotes.confirm(f.actor, f.request.id, confirmation(f))
      : action === 'REJECT' ? () => h.quotes.reject(f.owner, f.request.id, { expectedVersion: f.q.version, expectedQuoteRevision: 1 })
        : () => h.quotes.withdraw(f.actor, f.request.id, { expectedVersion: f.q.version, expectedQuoteRevision: 1, target: 'CONTACT' });
    await expect(operation()).rejects.toMatchObject({ status: 409 }); expect((await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } })).status).toBe('EXPIRED');
    expect(await h.db.transactionConsentEvent.count({ where: { purchaseRequestId: f.request.id } })).toBe(before); await untouched(f);
  });
  it('manual carrier quote supports owned address; address edit requires fresh version/consent', async () => {
    const f = await fixture(); const address = await h.db.address.create({ data: { userId: f.actor.id, recipientName: 'Declared SELF', phone: '0900000000', address: 'Synthetic private street', provinceCode: '01', wardCode: '00001' } });
    const s = await h.quotes.stageSelection(f.actor, f.request.id, 'buyer', { name: '', phone: '' }, address.id);
    const b = await h.quotes.replaceBuyerSelection(f.actor, f.request.id, { expectedVersion: 1, expectedQuoteRevision: 0, selectionId: s.id, selectionVersion: s.version, deliveryAddressId: address.id,
      recipientKind: 'SELF', selfDeclared: true, consentGiven: true, policyVersion: CONTACT_POLICY_VERSION });
    const q = await h.quotes.quote(f.owner, f.request.id, { ...f.quote, expectedVersion: b.version, deliveryMethod: 'MANUAL_CARRIER', requiresDeliveryAddress: true,
      collectionTerms: { collector: 'CARRIER', sellerAdvancesShipping: true, buyerPaysConfirmedTotal: true, carrierCodSupportedDeclared: true } });
    await h.db.address.update({ where: { id: address.id }, data: { phone: '0900000005' } });
    await expect(h.quotes.confirm(f.actor, f.request.id, { ...confirmation({ ...f, q }), expectedSelectionId: s.id, expectedSelectionVersion: s.version })).rejects.toMatchObject({ status: 409 });
    expect((await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } })).confirmedAt).toBeNull(); await untouched(f);
  });
  it('foreign address/reused selection/stale selection version fail closed without orphan claim', async () => {
    const f = await quoted(); const s = await h.quotes.stageSelection(f.actor, f.request.id, 'buyer', { name: 'Own', phone: '0900000000', requiresDeliveryAddress: false });
    const address = await h.db.address.create({ data: { userId: f.outsider.id, recipientName: 'Foreign', phone: '0900000000', address: 'Synthetic' } });
    await expect(h.quotes.replaceBuyerSelection(f.actor, f.request.id, { expectedVersion: f.q.version, expectedQuoteRevision: 1, selectionId: s.id, selectionVersion: s.version, deliveryAddressId: address.id,
      recipientKind: 'SELF', selfDeclared: true, consentGiven: true, policyVersion: CONTACT_POLICY_VERSION })).rejects.toMatchObject({ status: 400 });
    expect((await h.db.privateContactSelection.findUniqueOrThrow({ where: { id: s.id } })).boundRequestId).toBeNull(); await untouched(f);
    await expect(h.quotes.replaceBuyerSelection(f.actor, f.request.id, { expectedVersion: f.q.version, expectedQuoteRevision: 1, selectionId: s.id, selectionVersion: s.version + 1,
      recipientKind: 'SELF', selfDeclared: true, consentGiven: true, policyVersion: CONTACT_POLICY_VERSION })).rejects.toMatchObject({ status: 404 });
    await expect(h.quotes.quote(f.owner, f.request.id, { ...f.quote, selectionId: s.id, selectionVersion: s.version })).rejects.toMatchObject({ status: 404 });
  });
  it.each(['PRICE', 'HIDE', 'TYPE', 'SUSPEND', 'ADDRESS', 'EXPIRY'] as const)('forced %s blocker wait revalidates current terms/time before write', async mode => {
    const f = await quoted(mode === 'ADDRESS'); const lock = new Client({ connectionString: h.connectionString }); await lock.connect();
    const table = mode === 'ADDRESS' || mode === 'SUSPEND' ? 'User' : mode === 'EXPIRY' ? 'PurchaseRequest' : 'Listing';
    const id = mode === 'ADDRESS' ? f.actor.id : mode === 'SUSPEND' ? f.owner.id : mode === 'EXPIRY' ? f.request.id : f.listing.id;
    try {
      await lock.query('BEGIN'); await lock.query(`SELECT id FROM "${h.schema}"."${table}" WHERE id=$1 FOR UPDATE`, [id]);
      const pid = (await lock.query('SELECT pg_backend_pid() AS pid')).rows[0].pid as number;
      const input = { ...f.quote, expectedVersion: f.q.version, expectedQuoteRevision: 1, shippingFee: 20000 };
      const result = (mode === 'ADDRESS' ? h.quotes.confirm(f.actor, f.request.id, confirmation(f)) : h.quotes.quote(f.owner, f.request.id, input)).then(value => ({ value }), error => ({ error: error as Error }));
      let waited = false;
      for (let i = 0; i < 100; i++) { const { rows } = await h.connection.query('SELECT count(*)::int n FROM pg_stat_activity WHERE application_name=$1 AND $2=ANY(pg_blocking_pids(pid))', [h.schema, pid]);
        if (rows[0].n > 0) { waited = true; break; } await new Promise(resolve => setTimeout(resolve, 20)); }
      expect(waited).toBe(true);
      if (mode === 'EXPIRY') await lock.query(`UPDATE "${h.schema}"."PurchaseRequest" SET "createdAt"=timezone('UTC',CURRENT_TIMESTAMP)-interval '49 hours',"expiresAt"=timezone('UTC',CURRENT_TIMESTAMP)-interval '1 hour' WHERE id=$1`, [id]);
      else if (mode === 'ADDRESS') await lock.query(`UPDATE "${h.schema}"."Address" SET phone='0900000006' WHERE id=$1`, [f.address!.id]);
      else {
        const patch = mode === 'PRICE' ? 'price=200000' : mode === 'HIDE' ? 'status=\'HIDDEN\'' : mode === 'TYPE' ? '"listingType"=\'FREE_EXCHANGE\',price=0' : '"suspendedAt"=CURRENT_TIMESTAMP';
        await lock.query(`UPDATE "${h.schema}"."${table}" SET ${patch} WHERE id=$1`, [id]);
      }
      await lock.query('COMMIT'); expect(await result).toHaveProperty('error');
      const row = await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.request.id } }); expect(row.quoteRevision).toBe(1); expect(row.confirmedAt).toBeNull();
      if (mode === 'EXPIRY') expect(row.status).toBe('EXPIRED'); await untouched(f);
    } finally { await lock.query('ROLLBACK'); await lock.end(); }
  });
  it('unpublished policy blocks seller/buyer affirmative capture; withdrawal is not a new consent grant', async () => {
    const f = await quoted(); const closed = new PurchaseQuotesService(h.db, h.store, undefined, h.schema);
    await expect(closed.quote(f.owner, f.request.id, f.quote)).rejects.toMatchObject({ status: 503 }); await expect(closed.confirm(f.actor, f.request.id, confirmation(f))).rejects.toMatchObject({ status: 503 });
    const result = await closed.withdraw(f.actor, f.request.id, { expectedVersion: f.q.version, expectedQuoteRevision: 1, target: 'CONTACT' }); expect(result.buyerConfirmed).toBe(false); await untouched(f);
  });
});
