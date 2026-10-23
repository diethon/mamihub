import { randomBytes, randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { ContactCrypto } from '../src/modules/private-contact/contact-crypto.js';
import { PrivateContactStore, privateContactTransaction } from '../src/modules/private-contact/private-contact.store.js';
import { migrateFixtureSchema } from './migration-fixture.js';
import { verifyTestDatabase } from './test-safety.mjs';

const connectionString = process.env.ORDER_TEST_DATABASE_URL;
describe.skipIf(!connectionString)('Private contact foundation - full SQL PostgreSQL history', () => {
  const schema = `order_test_${randomUUID().replaceAll('-', '')}`;
  let connection: Client, db: PrismaClient;
  const store = new PrivateContactStore(new ContactCrypto(new Map([['synthetic-v1', randomBytes(32)]]), 'synthetic-v1'));
  beforeAll(async () => {
    await verifyTestDatabase(); connection = new Client({ connectionString }); await connection.connect();
    try { await migrateFixtureSchema(connection, schema); }
    catch (error) {
      await connection.query('ROLLBACK');
      if (error instanceof Error) {
        const position = 'position' in error ? String(error.position) : '';
        const internal = 'internalPosition' in error ? String(error.internalPosition) : '';
        throw new Error(`Migration parsing failed: ${error.message}; position=${position}; internal=${internal}`);
      }
      throw error;
    }
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString }, { schema }) });
  }, 60000);
  afterAll(async () => {
    await verifyTestDatabase(); await db?.$disconnect();
    if (connection) { if (!/^order_test_[a-f0-9]{32}$/.test(schema)) throw new Error('Unsafe cleanup'); await connection.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`); await connection.end(); }
  });
  async function fixture() {
    const key = randomUUID();
    const [buyer, seller, outsider] = await Promise.all(['buyer', 'seller', 'outsider'].map(name => db.user.create({ data: { email: `${key}-${name}@example.test`, name } })));
    const category = await db.category.create({ data: { name: key, slug: key } });
    const listing = await db.listing.create({ data: { slug: key, name: 'Synthetic', price: 100000, stock: 2, sellerId: seller.id, categoryId: category.id,
      imageAlt: 'Synthetic', condition: 'GOOD', conditionDescription: 'Synthetic', location: 'Synthetic', status: 'ACTIVE' } });
    const request = await db.purchaseRequest.create({ data: { buyerId: buyer.id, sellerId: seller.id, listingId: listing.id, quantity: 1, requestKey: randomUUID(), creationFingerprint: 'a'.repeat(64), unitPrice: 100000, productName: 'Synthetic' } });
    const actor = { id: buyer.id, role: 'USER' as const }, owner = { id: seller.id, role: 'USER' as const };
    const selection = await db.$transaction(tx => store.createSelection(tx, actor, 'BUYER_DELIVERY', 1, { name: 'Synthetic buyer', phone: '0900000000', requiresDeliveryAddress: false }));
    const handover = await db.$transaction(tx => store.createSelection(tx, owner, 'SELLER_HANDOVER', 1, { name: 'Synthetic seller', phone: '0900000001' }));
    return { buyer, seller, outsider, listing, request, actor, owner, selection, handover };
  }
  it('stores encrypted minimal selection and authorizes own reads without stock/order writes', async () => {
    const f = await fixture();
    const own = await db.$transaction(tx => store.readOwnSelection(tx, f.actor, f.selection.id));
    expect(own.phone === '0900000000').toBe(true);
    const row = await db.privateContactSelection.findUniqueOrThrow({ where: { id: f.selection.id } });
    expect(Buffer.from(row.ciphertext).includes(Buffer.from(own.phone))).toBe(false);
    expect(await db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).toMatchObject({ stock: 2 });
    expect(await db.order.count({ where: { userId: f.buyer.id } })).toBe(0);
  });
  async function claimed() {
    const f = await fixture();
    await db.$transaction(tx => store.claimSelection(tx, f.actor, f.selection.id, f.request.id));
    await db.$transaction(tx => store.claimSelection(tx, f.owner, f.handover.id, f.request.id));
    return f;
  }
  async function evidence() {
    const f = await claimed();
    const buyerConsent = await db.$transaction(tx => store.recordConsent(tx, f.actor, f.request.id, f.selection.id, 'BUYER_REQUEST'));
    await db.purchaseRequest.update({ where: { id: f.request.id }, data: { quoteRevision: 1, quoteFingerprint: 'b'.repeat(64), deliveryMethod: 'SELLER_DELIVERY', requiresDeliveryAddress: false,
      shippingFee: 0, collectionTerms: { collector: 'SELLER', sellerAdvancesShipping: true, buyerPaysConfirmedTotal: true } } });
    const sellerConsent = await db.$transaction(tx => store.recordConsent(tx, f.owner, f.request.id, f.handover.id, 'SELLER_HANDOVER'));
    const confirmation = await db.$transaction(tx => store.recordConsent(tx, f.actor, f.request.id, f.selection.id, 'BUYER_CONFIRMATION', buyerConsent.id));
    const request = await db.purchaseRequest.update({ where: { id: f.request.id }, data: { buyerConfirmedRevision: 1, confirmedAt: confirmation.createdAt, status: 'ACCEPTED', resolvedAt: new Date() } });
    const order = await db.order.create({ data: { userId: f.buyer.id, purchaseRequestId: request.id, addressSnapshot: {}, status: 'PREPARING', subtotal: 100000, shipping: 0, total: 100000,
      items: { create: { productId: f.listing.id, sellerId: f.seller.id, productName: 'Synthetic', image: '', quantity: 1, unitPrice: 100000, status: 'PREPARING' } } } });
    const binding = { purchaseRequestId: request.id, orderId: order.id, buyerSelectionId: f.selection.id, sellerSelectionId: f.handover.id,
      buyerConsentId: buyerConsent.id, sellerConsentId: sellerConsent.id, confirmationId: confirmation.id, quoteRevision: 1 };
    // Synthetic structural fixture only. This is not an accept writer or evidence of stock allocation/consent capture.
    return { ...f, buyerConsent, sellerConsent, confirmation, order, binding };
  }
  async function sqlDenied(sql: string, values: unknown[], code = '23514') {
    await connection.query('BEGIN');
    try { await expect(connection.query(sql, values)).rejects.toMatchObject({ code }); }
    finally { await connection.query('ROLLBACK'); }
  }
  it.each(['USER', 'ADMIN'] as const)('denies foreign %s before decryption with no role bypass', async role => {
    const f = await fixture(); const actor = { id: f.outsider.id, role };
    await expect(db.$transaction(tx => store.readOwnSelection(tx, actor, f.selection.id))).rejects.toThrow('Private selection not found');
    await expect(db.$transaction(tx => store.claimSelection(tx, actor, f.selection.id, f.request.id))).rejects.toThrow('Private selection not found');
    expect((await db.privateContactSelection.findUniqueOrThrow({ where: { id: f.selection.id } })).boundRequestId).toBeNull();
  });
  it('denies suspended actor and wrong request owner without raw errors', async () => {
    const f = await fixture();
    await expect(db.$transaction(tx => store.claimSelection(tx, f.owner, f.handover.id, (randomUUID())))).rejects.toThrow('Purchase request not found');
    const foreign = await db.purchaseRequest.create({ data: { buyerId: f.outsider.id, sellerId: f.seller.id, listingId: f.listing.id, quantity: 1,
      requestKey: randomUUID(), creationFingerprint: 'a'.repeat(64), unitPrice: 100000, productName: 'Synthetic' } });
    await expect(privateContactTransaction(db, tx => store.claimSelection(tx, f.actor, f.selection.id, foreign.id))).rejects.toThrow('Purchase request not found');
    expect((await db.privateContactSelection.findUniqueOrThrow({ where: { id: f.selection.id } })).boundRequestId).toBeNull();
    await db.user.update({ where: { id: f.buyer.id }, data: { suspendedAt: new Date() } });
    await expect(db.$transaction(tx => store.readOwnSelection(tx, f.actor, f.selection.id))).rejects.toThrow('Unauthorized');
  });
  it('claims staged selection once, preserves ciphertext/AAD identity and reconciles same-request replay', async () => {
    const f = await fixture(); const before = await db.privateContactSelection.findUniqueOrThrow({ where: { id: f.selection.id } });
    const first = await db.$transaction(tx => store.claimSelection(tx, f.actor, f.selection.id, f.request.id));
    expect(await db.$transaction(tx => store.claimSelection(tx, f.actor, f.selection.id, f.request.id))).toEqual(first);
    const after = await db.privateContactSelection.findUniqueOrThrow({ where: { id: f.selection.id } });
    expect(Buffer.from(before.ciphertext).equals(after.ciphertext)).toBe(true); expect(after.boundAt).not.toBeNull();
    expect((await db.$transaction(tx => store.readOwnSelection(tx, f.actor, f.selection.id))).phone === '0900000000').toBe(true);
  });
  it('concurrent cross-request claims commit one and never reuse selection', async () => {
    const f = await fixture(); const other = await db.listing.create({ data: { ...f.listing, id: randomUUID(), slug: randomUUID() } });
    const request = await db.purchaseRequest.create({ data: { buyerId: f.buyer.id, sellerId: f.seller.id, quantity: 1, unitPrice: 100000, productName: 'Synthetic', creationFingerprint: 'a'.repeat(64), listingId: other.id, requestKey: randomUUID() } });
    const results = await Promise.allSettled([f.request.id, request.id].map(id => db.$transaction(tx => store.claimSelection(tx, f.actor, f.selection.id, id))));
    expect(results.filter(result => result.status === 'fulfilled').length).toBe(1);
    expect(results.filter(result => result.status === 'rejected').length).toBe(1);
    const saved = await db.privateContactSelection.findUniqueOrThrow({ where: { id: f.selection.id } });
    const losing = saved.boundRequestId === f.request.id ? request.id : f.request.id;
    await expect(db.$transaction(tx => store.claimSelection(tx, f.actor, f.selection.id, losing))).rejects.toThrow('Selection cannot be claimed');
    expect(await db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).toMatchObject({ stock: 2 });
  });
  it.each(['id', 'ownerId', 'version', 'keyId', 'ciphertext', 'nonce', 'authTag', 'formatVersion'] as const)('SQL rejects silent immutable %s rewrite', async field => {
    const f = await fixture(); const row = await db.privateContactSelection.findUniqueOrThrow({ where: { id: f.selection.id } });
    const value = field === 'version' || field === 'formatVersion' ? 2 : field === 'ciphertext' || field === 'nonce' || field === 'authTag' ? randomBytes(16) : field === 'ownerId' ? f.seller.id : randomUUID();
    await sqlDenied(`UPDATE "PrivateContactSelection" SET "${field}"=$2 WHERE id=$1`, [row.id, value]);
    expect(Buffer.from((await db.privateContactSelection.findUniqueOrThrow({ where: { id: row.id } })).ciphertext).equals(row.ciphertext)).toBe(true);
  });
  it('SQL enforces envelope dimensions, FK, nonce uniqueness and version uniqueness', async () => {
    const f = await fixture(); const row = await db.privateContactSelection.findUniqueOrThrow({ where: { id: f.selection.id } });
    await expect(db.privateContactSelection.create({ data: { ...row, id: randomUUID() } })).rejects.toMatchObject({ code: 'P2002' });
    for (const patch of [{ nonce: randomBytes(11) }, { authTag: randomBytes(15) }, { version: 0 }, { formatVersion: 2 }]) {
      await expect(db.privateContactSelection.create({ data: { ...row, id: randomUUID(), nonce: randomBytes(12), ...patch } })).rejects.toBeDefined();
    }
    await sqlDenied('INSERT INTO "PrivateContactSelection"(id,"ownerId",kind,ciphertext,"keyId",nonce,"authTag") SELECT $2,$3,kind,ciphertext,"keyId",$4,"authTag" FROM "PrivateContactSelection" WHERE id=$1',
      [row.id, randomUUID(), randomUUID(), randomBytes(12)], '23503');
    await db.$transaction(tx => store.claimSelection(tx, f.actor, f.selection.id, f.request.id));
    const second = await db.$transaction(tx => store.createSelection(tx, f.actor, 'BUYER_DELIVERY', 1, { name: 'Synthetic', phone: '0900000000', requiresDeliveryAddress: false }));
    await expect(db.$transaction(tx => store.claimSelection(tx, f.actor, second.id, f.request.id))).rejects.toThrow('Private contact operation conflicted');
    expect((await db.privateContactSelection.findUniqueOrThrow({ where: { id: second.id } })).boundRequestId).toBeNull();
  });
  it('records server-derived consent version/digest/clock without contact payload; append-only update/delete denied', async () => {
    const f = await claimed(); const event = await db.$transaction(tx => store.recordConsent(tx, f.actor, f.request.id, f.selection.id, 'BUYER_REQUEST'));
    expect(event).toMatchObject({ actorId: f.actor.id, recipientKind: 'SELF', quoteRevision: 0, policyVersion: 'mamihub-transaction-contact-v1' });
    expect(JSON.stringify(event).includes('0900000000')).toBe(false); expect(event.createdAt.getTime()).toBeGreaterThanOrEqual(f.request.createdAt.getTime());
    await sqlDenied('UPDATE "TransactionConsentEvent" SET "quoteRevision"=1 WHERE id=$1', [event.id]);
    await sqlDenied('DELETE FROM "TransactionConsentEvent" WHERE id=$1', [event.id]);
  });
  it('rejects wrong actor/capability, stale quote and fake digest at database boundary', async () => {
    const f = await claimed();
    await expect(db.$transaction(tx => store.recordConsent(tx, f.owner, f.request.id, f.selection.id, 'BUYER_REQUEST'))).rejects.toThrow('Consent subject not found');
    await expect(db.$transaction(tx => store.recordConsent(tx, f.actor, f.request.id, f.selection.id, 'SELLER_HANDOVER'))).rejects.toThrow('Private contact operation conflicted');
    const good = await db.$transaction(tx => store.recordConsent(tx, f.actor, f.request.id, f.selection.id, 'BUYER_REQUEST'));
    for (const patch of [{ actorId: f.seller.id }, { contentDigest: 'f'.repeat(64) }, { policyVersion: 'unapproved' }, { recipientKind: 'THIRD_PARTY' }, { quoteRevision: 1 }]) {
      await expect(db.transactionConsentEvent.create({ data: { ...good, id: randomUUID(), ...patch } })).rejects.toBeDefined();
    }
  });
  it('withdrawal is append-only, same-subject and blocks confirmation reuse', async () => {
    const f = await claimed(); const event = await db.$transaction(tx => store.recordConsent(tx, f.actor, f.request.id, f.selection.id, 'BUYER_REQUEST'));
    const withdrawal = await db.$transaction(tx => store.recordConsent(tx, f.actor, f.request.id, f.selection.id, 'WITHDRAWAL', event.id));
    expect(withdrawal.contentDigest).toBeNull(); expect(withdrawal.policyVersion).toBeNull();
    await expect(db.$transaction(tx => store.recordConsent(tx, f.actor, f.request.id, f.selection.id, 'WITHDRAWAL', event.id))).rejects.toThrow('Private contact operation conflicted');
    expect(await db.transactionConsentEvent.count({ where: { predecessorId: event.id, type: 'WITHDRAWAL' } })).toBe(1);
    await db.purchaseRequest.update({ where: { id: f.request.id }, data: { quoteRevision: 1, quoteFingerprint: 'b'.repeat(64), deliveryMethod: 'SELLER_DELIVERY', requiresDeliveryAddress: false, shippingFee: 0,
      collectionTerms: { collector: 'SELLER', sellerAdvancesShipping: true, buyerPaysConfirmedTotal: true } } });
    await expect(db.$transaction(tx => store.recordConsent(tx, f.actor, f.request.id, f.selection.id, 'BUYER_CONFIRMATION', event.id))).rejects.toThrow('Private contact operation conflicted');
    expect(await db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).toMatchObject({ stock: 2 });
  });
  it('persists structurally committed binding with null clocks, nullable meeting Address and unchanged stock', async () => {
    const f = await evidence(); const before = await db.order.findUniqueOrThrow({ where: { id: f.order.id }, include: { items: true } });
    const result = await db.$transaction(tx => store.persistBinding(tx, f.owner, f.binding));
    expect(result).toMatchObject({ completedAt: null, cancelledAt: null, accessRevokedAt: null, retentionAnchorAt: null });
    expect(await db.order.findUniqueOrThrow({ where: { id: f.order.id }, include: { items: true } })).toEqual(before);
    expect(await db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).toMatchObject({ stock: 2 });
    await expect(db.$transaction(tx => store.persistBinding(tx, f.owner, f.binding))).rejects.toThrow('Private contact operation conflicted');
    expect(await db.transactionContactBinding.count({ where: { purchaseRequestId: f.request.id } })).toBe(1);
  });
  it('rejects foreign caller and structurally wrong binding; failed writes roll back cleanly', async () => {
    const f = await evidence();
    await expect(db.$transaction(tx => store.persistBinding(tx, { id: f.outsider.id, role: 'ADMIN' }, f.binding))).rejects.toThrow('Committed transaction not found');
    await expect(privateContactTransaction(db, async tx => {
      await store.createSelection(tx, f.actor, 'BUYER_DELIVERY', 2, { name: 'Synthetic', phone: '0900000000', requiresDeliveryAddress: false });
      await store.persistBinding(tx, f.owner, { ...f.binding, sellerConsentId: f.buyerConsent.id });
    })).rejects.toThrow('Private contact operation conflicted');
    expect(await db.transactionContactBinding.count({ where: { purchaseRequestId: f.request.id } })).toBe(0);
    expect(await db.privateContactSelection.count({ where: { ownerId: f.buyer.id } })).toBe(1);
  });
  it('cannot create an orphan Order binding or fake initial completion clock', async () => {
    const f = await evidence();
    for (const patch of [{ orderId: randomUUID() }, { completedAt: new Date() }, { buyerSelectionId: f.handover.id }, { quoteRevision: 2 }]) {
      await expect(db.transactionContactBinding.create({ data: { ...f.binding, id: randomUUID(), ...patch } })).rejects.toBeDefined();
    }
    expect(await db.transactionContactBinding.count({ where: { purchaseRequestId: f.request.id } })).toBe(0);
  });
  it('enables RLS and denies restricted reads/writes even with temporary grants', async () => {
    const f = await evidence();
    await privateContactTransaction(db, tx => store.persistBinding(tx, f.owner, f.binding));
    for (const role of ['anon', 'authenticated']) {
      await connection.query('BEGIN');
      try {
        await connection.query(`GRANT USAGE ON SCHEMA "${schema}" TO ${role}; GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA "${schema}" TO ${role}; SET LOCAL ROLE ${role}`);
        for (const table of ['PrivateContactSelection', 'TransactionConsentEvent', 'TransactionContactBinding']) {
          expect((await connection.query(`SELECT count(*)::int AS count FROM "${table}"`)).rows[0].count).toBe(0);
        }
        await connection.query('SAVEPOINT denied');
        await expect(connection.query('INSERT INTO "PrivateContactSelection"(id,"ownerId",kind,ciphertext,"keyId",nonce,"authTag") VALUES ($1,$2,\'BUYER_DELIVERY\',$3,\'synthetic\',$4,$5)',
          [randomUUID(), f.buyer.id, randomBytes(1), randomBytes(12), randomBytes(16)])).rejects.toMatchObject({ code: '42501' });
        await connection.query('ROLLBACK TO SAVEPOINT denied');
      } finally { await connection.query('ROLLBACK'); }
    }
    expect((await connection.query('SELECT count(*)::int AS count FROM pg_policies WHERE schemaname=$1', [schema])).rows[0].count).toBe(0);
  });
  it('denies missing reader key, invalid payload and cross-subject FK mutation without leaking private values', async () => {
    const f = await fixture();
    const missing = new PrivateContactStore(new ContactCrypto(new Map([['other-key', randomBytes(32)]]), 'other-key'));
    await expect(privateContactTransaction(db, tx => missing.readOwnSelection(tx, f.actor, f.selection.id))).rejects.toThrow('Private contact storage unavailable');
    await expect(privateContactTransaction(db, tx => store.createSelection(tx, f.actor, 'BUYER_DELIVERY', 1, { name: 'Synthetic', phone: '0900000000', recipientKind: 'THIRD_PARTY' }))).rejects.toThrow('Invalid private contact input');
    expect(await db.privateContactSelection.count({ where: { ownerId: f.buyer.id } })).toBe(1);
    await sqlDenied('DELETE FROM "User" WHERE id=$1', [f.buyer.id], '23503');
  });
  it('keeps binding references immutable, denies delete and clock clearing after a synthetic future transition', async () => {
    const f = await evidence(); const binding = await privateContactTransaction(db, tx => store.persistBinding(tx, f.owner, f.binding));
    await sqlDenied('UPDATE "TransactionContactBinding" SET "quoteRevision"=2 WHERE id=$1', [binding.id]);
    await sqlDenied('DELETE FROM "TransactionContactBinding" WHERE id=$1', [binding.id]);
    await sqlDenied('UPDATE "TransactionContactBinding" SET "retentionAnchorAt"=CURRENT_TIMESTAMP WHERE id=$1', [binding.id]);
    // Shape-only future lifecycle fixture: not a handover proof or a seven-day access implementation.
    await connection.query('UPDATE "TransactionContactBinding" SET "completedAt"=CURRENT_TIMESTAMP,"retentionAnchorAt"=CURRENT_TIMESTAMP WHERE id=$1', [binding.id]);
    await sqlDenied('UPDATE "TransactionContactBinding" SET "completedAt"=NULL,"retentionAnchorAt"=NULL WHERE id=$1', [binding.id]);
    await sqlDenied('UPDATE "TransactionContactBinding" SET "cancelledAt"=CURRENT_TIMESTAMP WHERE id=$1', [binding.id]);
  });
  it('catalog verifies invoker guards, deferred binding validation and append-only withdrawal uniqueness', async () => {
    const triggers = (await connection.query('SELECT tgname,tgdeferrable,tginitdeferred FROM pg_trigger WHERE tgrelid IN (SELECT oid FROM pg_class WHERE relnamespace=$1::regnamespace) AND NOT tgisinternal', [schema])).rows;
    for (const name of ['PrivateContactSelection_guard', 'TransactionConsentEvent_guard', 'TransactionContactBinding_immutable']) expect(triggers.some(row => row.tgname === name)).toBe(true);
    expect(triggers.find(row => row.tgname === 'TransactionContactBinding_validate')).toMatchObject({ tgdeferrable: true, tginitdeferred: true });
    const functions = (await connection.query('SELECT proname,prosecdef FROM pg_proc WHERE pronamespace=$1::regnamespace', [schema])).rows;
    for (const name of ['private_selection_guard', 'private_consent_guard', 'private_binding_immutable', 'private_binding_validate']) expect(functions.find(row => row.proname === name)?.prosecdef).toBe(false);
    const index = (await connection.query('SELECT indexdef FROM pg_indexes WHERE schemaname=$1 AND indexname=$2', [schema, 'TransactionConsentEvent_one_withdrawal'])).rows[0];
    expect(index.indexdef).toMatch(/UNIQUE.*predecessorId.*WHERE.*WITHDRAWAL/);
  });
  it('rejects expiry claims and stale seller consent when quote changes before binding commit', async () => {
    const expired = await fixture();
    await connection.query('UPDATE "PurchaseRequest" SET "createdAt"=CURRENT_TIMESTAMP-interval \'49 hours\',"expiresAt"=CURRENT_TIMESTAMP-interval \'1 hour\' WHERE id=$1', [expired.request.id]);
    await expect(privateContactTransaction(db, tx => store.claimSelection(tx, expired.actor, expired.selection.id, expired.request.id))).rejects.toThrow('Private contact operation conflicted');
    expect((await db.privateContactSelection.findUniqueOrThrow({ where: { id: expired.selection.id } })).boundRequestId).toBeNull();
    const f = await claimed();
    const bc = await privateContactTransaction(db, tx => store.recordConsent(tx, f.actor, f.request.id, f.selection.id, 'BUYER_REQUEST'));
    const sc = await privateContactTransaction(db, tx => store.recordConsent(tx, f.owner, f.request.id, f.handover.id, 'SELLER_HANDOVER'));
    await db.purchaseRequest.update({ where: { id: f.request.id }, data: { quoteRevision: 1, quoteFingerprint: 'b'.repeat(64), deliveryMethod: 'SELLER_DELIVERY', requiresDeliveryAddress: false, shippingFee: 0,
      collectionTerms: { collector: 'SELLER', sellerAdvancesShipping: true, buyerPaysConfirmedTotal: true } } });
    const cf = await privateContactTransaction(db, tx => store.recordConsent(tx, f.actor, f.request.id, f.selection.id, 'BUYER_CONFIRMATION', bc.id));
    await db.purchaseRequest.update({ where: { id: f.request.id }, data: { buyerConfirmedRevision: 1, confirmedAt: cf.createdAt, status: 'ACCEPTED', resolvedAt: new Date() } });
    const order = await db.order.create({ data: { userId: f.buyer.id, purchaseRequestId: f.request.id, addressSnapshot: {}, status: 'PREPARING', subtotal: 100000, shipping: 0, total: 100000,
      items: { create: { productId: f.listing.id, sellerId: f.seller.id, productName: 'Synthetic', image: '', quantity: 1, unitPrice: 100000, status: 'PREPARING' } } } });
    await expect(privateContactTransaction(db, tx => store.persistBinding(tx, f.owner, { purchaseRequestId: f.request.id, orderId: order.id,
      buyerSelectionId: f.selection.id, sellerSelectionId: f.handover.id, buyerConsentId: bc.id, sellerConsentId: sc.id, confirmationId: cf.id, quoteRevision: 1 }))).rejects.toThrow('Private contact operation conflicted');
    expect(await db.transactionContactBinding.count({ where: { purchaseRequestId: f.request.id } })).toBe(0);
  });

  it('upgrades populated 15-migration legacy data byte-for-byte without new consent, bindings or stock writes', async () => {
    const upgradeSchema = `order_test_${randomUUID().replaceAll('-', '')}`;
    const client = new Client({ connectionString }); let before: unknown;
    await verifyTestDatabase(); await client.connect();
    const cleanup = async () => {
      await client.query('ROLLBACK'); await verifyTestDatabase();
      if (!/^order_test_[a-f0-9]{32}$/.test(upgradeSchema)) throw new Error('Unsafe cleanup');
      await client.query(`DROP SCHEMA IF EXISTS "${upgradeSchema}" CASCADE`);
    };
    const snapshot = async () => (await client.query(`SELECT
      (SELECT jsonb_agg(to_jsonb(o) ORDER BY id) FROM "Order" o) AS orders,
      (SELECT jsonb_agg(to_jsonb(i) ORDER BY id) FROM "OrderItem" i) AS items,
      (SELECT jsonb_agg(to_jsonb(l) ORDER BY id) FROM "Listing" l) AS listings,
      (SELECT jsonb_agg(to_jsonb(c) ORDER BY id) FROM "Coupon" c) AS coupons,
      (SELECT jsonb_agg(to_jsonb(r) ORDER BY id) FROM "CouponRedemption" r) AS redemptions`)).rows[0];
    try {
      await migrateFixtureSchema(client, upgradeSchema, async name => {
        if (name !== '202610130001_private_contact_consent_foundation') return;
        await client.query(`INSERT INTO "User" (id,email,name) VALUES ('upgrade-buyer','upgrade-buyer@example.test','Buyer'),
          ('upgrade-seller','upgrade-seller@example.test','Seller'),('upgrade-seller2','upgrade-seller2@example.test','Seller2');
          INSERT INTO "Category" (id,name,slug) VALUES ('upgrade-category','Fixture','upgrade-category');
          INSERT INTO "Listing" (id,slug,name,price,stock,"imageAlt","categoryId","sellerId",condition,"conditionDescription",location,"updatedAt")
          VALUES ('upgrade-listing','upgrade-listing','Historical',100000,2,'Fixture','upgrade-category','upgrade-seller','GOOD','Fixture','Fixture',now());
          INSERT INTO "Address" (id,"userId","recipientName",phone,address,"updatedAt") VALUES ('upgrade-address','upgrade-buyer','Synthetic','0900000000','Synthetic',now());
          INSERT INTO "Coupon" (id,code,name,"discountType","discountValue","startAt","endAt","updatedAt")
          VALUES ('upgrade-coupon','OLD-UPGRADE','Historical','FIXED_AMOUNT',10000,now(),now()+interval '1 day',now());
          INSERT INTO "Order" (id,"userId","addressId","addressSnapshot",subtotal,shipping,total,"couponId","couponCode","discountAmount",status)
          VALUES ('upgrade-order','upgrade-buyer','upgrade-address','{"recipientName":"Synthetic","address":"Synthetic"}',190000,10000,200000,'upgrade-coupon','OLD-UPGRADE',10000,'SHIPPING');
          INSERT INTO "OrderItem" (id,"orderId","productId","sellerId","productName",image,quantity,"unitPrice",status)
          VALUES ('upgrade-item','upgrade-order','upgrade-listing','upgrade-seller','Historical','',1,100000,'SHIPPING'),
          ('upgrade-item2','upgrade-order','upgrade-listing','upgrade-seller2','Historical','',1,100000,'PREPARING');
          INSERT INTO "CouponRedemption" (id,"couponId","userId","orderId","discountAmount")
          VALUES ('upgrade-redemption','upgrade-coupon','upgrade-buyer','upgrade-order',10000);`);
        before = await snapshot();
      });
      expect(before).toBeDefined(); expect(await snapshot()).toEqual(before);
      for (const table of ['PrivateContactSelection', 'TransactionConsentEvent', 'TransactionContactBinding']) {
        expect((await client.query(`SELECT count(*)::int AS count FROM "${table}"`)).rows[0].count).toBe(0);
      }
    } finally {
      try { await cleanup(); } finally { await client.end(); }
    }
  });
});
