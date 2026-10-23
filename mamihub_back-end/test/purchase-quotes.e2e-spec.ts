import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import * as argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { configureApp } from '../src/configure-app.js';
import { MailService } from '../src/modules/mail/mail.service.js';
import { CONTACT_POLICY_VERSION } from '../src/modules/private-contact/consent-policy.js';
import { buyerRequestDatabase } from './buyer-request-fixture.js';
import { sandboxPurchaseModule, privatePurchaseHeaders } from './sandbox-purchase-requests.module.js';

describe('Seller quote and buyer confirmation HTTP / real JWT + full16 PostgreSQL', () => {
  let h: Awaited<ReturnType<typeof buyerRequestDatabase>>, app: INestApplication;
  const mail = { sendVerification: vi.fn(), sendReset: vi.fn(), sendOrderConfirmation: vi.fn(), sendSellerOrderNotification: vi.fn() };
  const http = () => request(app.getHttpServer());
  const headers = (token: string) => ({ Authorization: `Bearer ${token}` });
  function safe(response: { body: unknown; headers: Record<string, string> }) {
    expect(response.headers['cache-control']).toBe('no-store');
    for (const key of ['phone', 'address', 'addressSnapshot', 'deliveryAddressId', 'selectionId', 'ownerId', 'buyerId', 'sellerId', 'ciphertext', 'nonce', 'authTag', 'keyId', 'contentDigest', 'predecessorId']) expect(JSON.stringify(response.body)).not.toContain(`"${key}"`);
  }
  async function fixture() {
    const f = await h.fixture(); const password = 'Synthetic-quote-password-123'; const passwordHash = await argon2.hash(password);
    await h.db.user.updateMany({ where: { id: { in: [f.buyer.id, f.seller.id, f.outsider.id] } }, data: { passwordHash } });
    await h.db.user.update({ where: { id: f.outsider.id }, data: { role: 'ADMIN' } });
    const login = async (email: string) => (await http().post('/api/auth/login').send({ email, password }).expect(200)).body.accessToken as string;
    const buyer = await login(f.buyer.email), seller = await login(f.seller.email), foreign = await login(f.outsider.email);
    const response = await http().post('/api/purchase-requests').set(headers(buyer)).send(f.input).expect(201); const id = response.body.id as string;
    const owner = { id: f.seller.id, role: f.seller.role };
    const handover = await h.quotes.stageSelection(owner, id, 'seller', { name: 'Seller handover', phone: '0900000001' });
    const quote = { expectedVersion: 1, expectedQuoteRevision: 0, deliveryMethod: 'SELLER_DELIVERY', requiresDeliveryAddress: false, shippingFee: 0,
      collectionTerms: { collector: 'SELLER', sellerAdvancesShipping: true, buyerPaysConfirmedTotal: true }, selectionId: handover.id,
      selectionVersion: handover.version, consentGiven: true, policyVersion: CONTACT_POLICY_VERSION };
    return { ...f, owner, buyer, seller, foreign, id, quote };
  }
  beforeAll(async () => {
    h = await buyerRequestDatabase(); const module = await Test.createTestingModule({ imports: [AppModule, await sandboxPurchaseModule(h.db, h.store, h.schema)] })
      .overrideProvider(PrismaService).useValue(h.db).overrideProvider(MailService).useValue(mail).compile();
    app = module.createNestApplication({ logger: false }); privatePurchaseHeaders(app); configureApp(app); await app.listen(0, '127.0.0.1');
  }, 60000);
  beforeEach(() => app.get<ThrottlerStorageService>(ThrottlerStorage).onApplicationShutdown());
  afterAll(async () => { await app?.close(); await h?.cleanup(); });
  it('unmounted production shape returns404 for all seller/buyer quote actions', async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(PrismaService).useValue(h.db).overrideProvider(MailService).useValue(mail).compile();
    const prod = module.createNestApplication({ logger: false }); configureApp(prod); await prod.init(); const p = request(prod.getHttpServer());
    const id = randomUUID();
    for (const path of [`/api/seller/purchase-requests/${id}/quote`, `/api/seller/purchase-requests/${id}/reject`, `/api/purchase-requests/${id}/confirm`, `/api/purchase-requests/${id}/withdraw-consent`, `/api/purchase-requests/${id}/delivery-selection`]) await p.post(path).send({}).expect(404);
    await p.get('/api/seller/purchase-requests').expect(404); await prod.close();
  });
  it('JWT missing/invalid, foreign ADMIN and non-seller cannot enumerate or read own buyer request as seller', async () => {
    safe(await http().get('/api/seller/purchase-requests').expect(401)); safe(await http().get('/api/seller/purchase-requests').set(headers('invalid')).expect(401));
    const f = await fixture();
    for (const token of [f.buyer, f.foreign]) {
      const existing = await http().get(`/api/seller/purchase-requests/${f.id}`).set(headers(token)).expect(404); safe(existing);
      const missing = await http().get(`/api/seller/purchase-requests/${randomUUID()}`).set(headers(token)).expect(404); safe(missing); expect(existing.body).toEqual(missing.body);
      expect((await http().get('/api/seller/purchase-requests').set(headers(token)).expect(200)).body.items).toEqual([]);
      safe(await http().post(`/api/seller/purchase-requests/${f.id}/quote`).set(headers(token)).send(f.quote).expect(404));
    }
    const list = await http().get('/api/seller/purchase-requests?page=1&limit=1').set(headers(f.seller)).expect(200); safe(list); expect(list.body.items).toHaveLength(1);
    await http().get('/api/seller/purchase-requests?limit=101').set(headers(f.seller)).expect(400);
  });
  it('seller quote, buyer confirm/replay and consent withdrawal return only commercial terms', async () => {
    const f = await fixture(); const q = await http().post(`/api/seller/purchase-requests/${f.id}/quote`).set(headers(f.seller)).send(f.quote).expect(200); safe(q);
    expect(q.body.quote).toMatchObject({ subtotal: 100000, discountAmount: 0, total: 100000, shippingFee: 0 });
    safe(await http().get(`/api/purchase-requests/${f.id}`).set(headers(f.buyer)).expect(200));
    const confirm = { expectedVersion: q.body.version, expectedQuoteRevision: q.body.quoteRevision, expectedQuoteFingerprint: q.body.quoteFingerprint,
      expectedSelectionId: f.selection.id, expectedSelectionVersion: f.selection.version, confirmationGiven: true, policyVersion: CONTACT_POLICY_VERSION };
    const c = await http().post(`/api/purchase-requests/${f.id}/confirm`).set(headers(f.buyer)).send(confirm).expect(200); safe(c); expect(c.body.buyerConfirmed).toBe(true);
    expect((await http().post(`/api/purchase-requests/${f.id}/confirm`).set(headers(f.buyer)).send(confirm).expect(200)).body).toEqual(c.body);
    const withdraw = { expectedVersion: c.body.version, expectedQuoteRevision: 1, target: 'CONFIRMATION' };
    const w = await http().post(`/api/purchase-requests/${f.id}/withdraw-consent`).set(headers(f.buyer)).send(withdraw).expect(200); safe(w); expect(w.body.buyerConfirmed).toBe(false);
    expect((await http().post(`/api/purchase-requests/${f.id}/withdraw-consent`).set(headers(f.buyer)).send(withdraw).expect(200)).body).toEqual(w.body);
    expect(await h.db.order.count({ where: { userId: f.actor.id } })).toBe(0); expect(await h.db.transactionContactBinding.count({ where: { purchaseRequestId: f.id } })).toBe(0);
    expect((await h.db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(2); expect(mail.sendOrderConfirmation).not.toHaveBeenCalled();
  });
  it('strict quote nested DTO rejects coupons/client price/contact/time/mapping and integer overflow', async () => {
    const f = await fixture();
    for (const patch of [{ couponCode: null }, { couponCode: '' }, { quantity: 2 }, { unitPrice: 1 }, { total: 1 }, { actorId: f.owner.id }, { consentedAt: 'forged' },
      { phone: '0900000000' }, { shippingFee: -1 }, { shippingFee: 2147483647 }, { deliveryMethod: 'PICKUP' }, { consentGiven: false }, { policyVersion: 'unknown' },
      { collectionTerms: { ...f.quote.collectionTerms, phone: 'forbidden' } }, { collectionTerms: { ...f.quote.collectionTerms, buyerPaysConfirmedTotal: false } },
      { deliveryMethod: 'MANUAL_CARRIER', requiresDeliveryAddress: false, collectionTerms: { collector: 'CARRIER', sellerAdvancesShipping: true, buyerPaysConfirmedTotal: true, carrierCodSupportedDeclared: true } }]) {
      const r = await http().post(`/api/seller/purchase-requests/${f.id}/quote`).set(headers(f.seller)).send({ ...f.quote, ...patch }).expect(400); expect(r.headers['cache-control']).toBe('no-store');
    }
    await http().post(`/api/seller/purchase-requests/${f.id}/quote?couponCode=`).set(headers(f.seller)).send(f.quote).expect(400);
    expect((await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.id } })).quoteRevision).toBe(0);
  });
  it('foreign buyer/seller/ADMIN confirm/withdraw/reject denied; stale fingerprint conflict', async () => {
    const f = await fixture(); const q = await http().post(`/api/seller/purchase-requests/${f.id}/quote`).set(headers(f.seller)).send(f.quote).expect(200);
    const b = { expectedVersion: q.body.version, expectedQuoteRevision: 1, expectedQuoteFingerprint: q.body.quoteFingerprint, expectedSelectionId: f.selection.id, expectedSelectionVersion: 1, confirmationGiven: true, policyVersion: CONTACT_POLICY_VERSION };
    for (const token of [f.seller, f.foreign]) safe(await http().post(`/api/purchase-requests/${f.id}/confirm`).set(headers(token)).send(b).expect(404));
    safe(await http().post(`/api/purchase-requests/${f.id}/confirm`).set(headers(f.buyer)).send({ ...b, expectedQuoteFingerprint: 'f'.repeat(64) }).expect(409));
    safe(await http().post(`/api/purchase-requests/${f.id}/withdraw-consent`).set(headers(f.foreign)).send({ expectedVersion: 2, expectedQuoteRevision: 1, target: 'CONTACT' }).expect(404));
    safe(await http().post(`/api/seller/purchase-requests/${f.id}/reject`).set(headers(f.buyer)).send({ expectedVersion: 2, expectedQuoteRevision: 1 }).expect(404));
  });
  it('seller own withdrawal blocks buyer confirm until affirmative new quote; contact replacement clears confirmation', async () => {
    const f = await fixture(); const q = await http().post(`/api/seller/purchase-requests/${f.id}/quote`).set(headers(f.seller)).send(f.quote).expect(200);
    const w = await http().post(`/api/purchase-requests/${f.id}/withdraw-consent`).set(headers(f.seller)).send({ expectedVersion: q.body.version, expectedQuoteRevision: 1, target: 'CONTACT' }).expect(200); safe(w);
    const confirm = { expectedVersion: w.body.version, expectedQuoteRevision: 1, expectedQuoteFingerprint: q.body.quoteFingerprint, expectedSelectionId: f.selection.id, expectedSelectionVersion: 1, confirmationGiven: true, policyVersion: CONTACT_POLICY_VERSION };
    await http().post(`/api/purchase-requests/${f.id}/confirm`).set(headers(f.buyer)).send(confirm).expect(409);
    const again = await http().post(`/api/seller/purchase-requests/${f.id}/quote`).set(headers(f.seller)).send({ ...f.quote, expectedVersion: w.body.version, expectedQuoteRevision: 1 }).expect(200);
    expect(again.body.quoteRevision).toBe(2);
    const s = await h.quotes.stageSelection(f.actor, f.id, 'buyer', { name: 'Changed own', phone: '0900000002', requiresDeliveryAddress: false });
    const changed = await http().post(`/api/purchase-requests/${f.id}/delivery-selection`).set(headers(f.buyer)).send({ expectedVersion: again.body.version, expectedQuoteRevision: 2,
      selectionId: s.id, selectionVersion: s.version, recipientKind: 'SELF', selfDeclared: true, consentGiven: true, policyVersion: CONTACT_POLICY_VERSION }).expect(200); safe(changed); expect(changed.body.buyerConfirmed).toBe(false);
  });
  it('seller reject replay preserves resolvedAt, buyer cancel and expired actions cannot revive', async () => {
    const f = await fixture(); const body = { expectedVersion: 1, expectedQuoteRevision: 0 };
    const r = await http().post(`/api/seller/purchase-requests/${f.id}/reject`).set(headers(f.seller)).send(body).expect(200); safe(r); expect(r.body.status).toBe('REJECTED');
    const first = await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.id } }); await http().post(`/api/seller/purchase-requests/${f.id}/reject`).set(headers(f.seller)).send(body).expect(200);
    expect((await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: f.id } })).resolvedAt).toEqual(first.resolvedAt);
    await http().post(`/api/seller/purchase-requests/${f.id}/quote`).set(headers(f.seller)).send(f.quote).expect(409);
    const expired = await fixture(); await h.connection.query(`UPDATE "${h.schema}"."PurchaseRequest" SET "createdAt"=timezone('UTC',CURRENT_TIMESTAMP)-interval '49 hours',"expiresAt"=timezone('UTC',CURRENT_TIMESTAMP)-interval '1 hour' WHERE id=$1`, [expired.id]);
    await http().post(`/api/seller/purchase-requests/${expired.id}/quote`).set(headers(expired.seller)).send(expired.quote).expect(409);
    expect((await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: expired.id } })).status).toBe('EXPIRED');
  });
});
