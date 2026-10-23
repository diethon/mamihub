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

describe('PR-3A.2 seller acceptance HTTP / live JWT + full16 PostgreSQL', () => {
  let h: Awaited<ReturnType<typeof buyerRequestDatabase>>, app: INestApplication;
  const mail = { sendVerification: vi.fn(), sendReset: vi.fn(), sendOrderConfirmation: vi.fn(), sendSellerOrderNotification: vi.fn() };
  const http = () => request(app.getHttpServer());
  const headers = (token: string) => ({ Authorization: `Bearer ${token}` });
  function safe(response: { body: unknown; headers: Record<string, string> }) {
    expect(response.headers['cache-control']).toBe('no-store');
    for (const key of ['phone', 'address', 'addressSnapshot', 'deliveryAddressId', 'selectionId', 'ciphertext', 'nonce', 'authTag', 'keyId', 'contentDigest', 'predecessorId', 'consentEvents']) expect(JSON.stringify(response.body)).not.toContain(`"${key}"`);
    for (const value of ['0900000000', '0900000001']) expect(JSON.stringify(response.body)).not.toContain(value);
  }
  async function fixture() {
    const f = await h.fixture(); const password = 'Synthetic-accept-password-123'; const passwordHash = await argon2.hash(password);
    await h.db.user.updateMany({ where: { id: { in: [f.buyer.id, f.seller.id, f.outsider.id] } }, data: { passwordHash } });
    await h.db.user.update({ where: { id: f.outsider.id }, data: { role: 'ADMIN' } });
    const login = async (email: string) => (await http().post('/api/auth/login').send({ email, password }).expect(200)).body.accessToken as string;
    const buyer = await login(f.buyer.email), seller = await login(f.seller.email), foreign = await login(f.outsider.email);
    const row = await h.service.create(f.actor, f.input); const owner = { id: f.seller.id, role: f.seller.role };
    const selection = await h.quotes.stageSelection(owner, row.id, 'seller', { name: 'Synthetic seller', phone: '0900000001' });
    const q = await h.quotes.quote(owner, row.id, { expectedVersion: 1, expectedQuoteRevision: 0, deliveryMethod: 'SELLER_DELIVERY', requiresDeliveryAddress: false, shippingFee: 0,
      collectionTerms: { collector: 'SELLER', sellerAdvancesShipping: true, buyerPaysConfirmedTotal: true }, selectionId: selection.id, selectionVersion: selection.version, consentGiven: true, policyVersion: CONTACT_POLICY_VERSION });
    const c = await h.quotes.confirm(f.actor, row.id, { expectedVersion: q.version, expectedQuoteRevision: 1, expectedQuoteFingerprint: q.quoteFingerprint!, expectedSelectionId: f.selection.id,
      expectedSelectionVersion: f.selection.version, confirmationGiven: true, policyVersion: CONTACT_POLICY_VERSION });
    return { ...f, owner, id: row.id, buyer, seller, foreign, dto: { expectedVersion: c.version, expectedQuoteRevision: 1, expectedQuoteFingerprint: c.quoteFingerprint! } };
  }
  const path = (id: string) => `/api/seller/purchase-requests/${id}/accept`;
  beforeAll(async () => {
    h = await buyerRequestDatabase(); const module = await Test.createTestingModule({ imports: [AppModule, await sandboxPurchaseModule(h.db, h.store, h.schema)] })
      .overrideProvider(PrismaService).useValue(h.db).overrideProvider(MailService).useValue(mail).compile();
    app = module.createNestApplication({ logger: false }); privatePurchaseHeaders(app); configureApp(app); await app.listen(0, '127.0.0.1');
  }, 60000);
  beforeEach(() => app.get<ThrottlerStorageService>(ThrottlerStorage).onApplicationShutdown());
  afterAll(async () => { await app?.close(); await h?.cleanup(); });
  it('production AppModule does not mount final acceptance', async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(PrismaService).useValue(h.db).overrideProvider(MailService).useValue(mail).compile();
    const prod = module.createNestApplication({ logger: false }); configureApp(prod); await prod.init();
    try { await request(prod.getHttpServer()).post(path(randomUUID())).send({}).expect(404); } finally { await prod.close(); }
  });
  it('success and replay expose only committed commercial resource; exactly one allocation and no real email', async () => {
    const f = await fixture(); const first = await http().post(path(f.id)).set(headers(f.seller)).send(f.dto).expect(200); safe(first);
    expect(first.body).toMatchObject({ requestId: f.id, order: { status: 'PREPARING', paymentMethod: 'COD', subtotal: 100000, shipping: 0, discountAmount: 0, total: 100000 } });
    expect(first.body.order.items).toHaveLength(1); expect(first.body.order.items[0]).toMatchObject({ status: 'PREPARING', quantity: 1, unitPrice: 100000 });
    const retry = await http().post(path(f.id)).set(headers(f.seller)).send(f.dto).expect(200); safe(retry); expect(retry.body).toEqual(first.body);
    expect(await h.db.order.count({ where: { purchaseRequestId: f.id } })).toBe(1);
    expect(await h.db.orderItem.count({ where: { orderId: first.body.order.id as string } })).toBe(1);
    expect(await h.db.transactionContactBinding.count({ where: { purchaseRequestId: f.id, orderId: first.body.order.id as string } })).toBe(1);
    expect((await h.db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(1);
    expect(mail.sendOrderConfirmation).not.toHaveBeenCalled(); expect(mail.sendSellerOrderNotification).not.toHaveBeenCalled();
  });
  it('JWT absent/invalid, buyer, foreign ADMIN and missing request all deny without enumeration', async () => {
    const f = await fixture(); safe(await http().post(path(f.id)).send(f.dto).expect(401)); safe(await http().post(path(f.id)).set(headers('invalid')).send(f.dto).expect(401));
    for (const token of [f.buyer, f.foreign]) {
      const existing = await http().post(path(f.id)).set(headers(token)).send(f.dto).expect(404); safe(existing);
      const missing = await http().post(path(randomUUID())).set(headers(token)).send(f.dto).expect(404); safe(missing); expect(existing.body).toEqual(missing.body);
    }
    expect(await h.db.order.count({ where: { purchaseRequestId: f.id } })).toBe(0);
  });
  it('strict DTO rejects actor/status/financial/contact override and every query parameter', async () => {
    const f = await fixture();
    for (const patch of [{ actorId: f.owner.id }, { sellerId: f.owner.id }, { status: 'ACCEPTED' }, { price: 1 }, { total: 1 }, { quantity: 2 }, { couponCode: '' }, { discountAmount: 1 }, { phone: '0900000000' },
      { expectedVersion: 0 }, { expectedQuoteRevision: -1 }, { expectedQuoteFingerprint: 'A'.repeat(64) }, { expectedQuoteFingerprint: 'f'.repeat(63) }]) safe(await http().post(path(f.id)).set(headers(f.seller)).send({ ...f.dto, ...patch }).expect(400));
    safe(await http().post(`${path(f.id)}?x=1`).set(headers(f.seller)).send(f.dto).expect(400));
    expect(await h.db.order.count({ where: { purchaseRequestId: f.id } })).toBe(0); expect((await h.db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(2);
  });
  it('stale fingerprint and withdrawn latest consent fail closed with no-store errors', async () => {
    const f = await fixture(); safe(await http().post(path(f.id)).set(headers(f.seller)).send({ ...f.dto, expectedQuoteFingerprint: 'f'.repeat(64) }).expect(409));
    const w = await h.quotes.withdraw(f.actor, f.id, { expectedVersion: f.dto.expectedVersion, expectedQuoteRevision: 1, target: 'CONTACT' });
    safe(await http().post(path(f.id)).set(headers(f.seller)).send({ ...f.dto, expectedVersion: w.version }).expect(409));
    expect(await h.db.order.count({ where: { purchaseRequestId: f.id } })).toBe(0); expect(await h.db.transactionContactBinding.count({ where: { purchaseRequestId: f.id } })).toBe(0);
  });
  it('live suspended session cannot accept or replay', async () => {
    const f = await fixture(); await h.db.user.update({ where: { id: f.owner.id }, data: { suspendedAt: new Date() } });
    safe(await http().post(path(f.id)).set(headers(f.seller)).send(f.dto).expect(401)); expect(await h.db.order.count({ where: { purchaseRequestId: f.id } })).toBe(0);
  });
  it('legacy order cancellation, inspection and seller shipping cannot mutate Model B binding lifecycle', async () => {
    const f = await fixture(); const accepted = await http().post(path(f.id)).set(headers(f.seller)).send(f.dto).expect(200); const id = accepted.body.order.id as string;
    const original = await h.db.order.findUniqueOrThrow({ where: { id }, include: { items: true, contactBinding: true } });
    await http().post(`/api/orders/${id}/cancel`).set(headers(f.buyer)).send({}).expect(409);
    await http().post(`/api/orders/${id}/inspection`).set(headers(f.buyer)).send({ accepted: true }).expect(409);
    await http().post(`/api/seller/orders/${id}/action`).set(headers(f.seller)).send({ action: 'SHIP' }).expect(409);
    expect(await h.db.order.findUniqueOrThrow({ where: { id }, include: { items: true, contactBinding: true } })).toEqual(original);
    expect((await h.db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(1);
  });
});
