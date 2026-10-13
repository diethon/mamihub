import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import * as argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { configureApp } from '../src/configure-app.js';
import { MailService } from '../src/modules/mail/mail.service.js';
import { buyerRequestDatabase } from './buyer-request-fixture.js';
import { privatePurchaseHeaders, sandboxPurchaseModule } from './sandbox-purchase-requests.module.js';
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler';

describe('Buyer PurchaseRequest isolated HTTP / real JWT session / PostgreSQL', () => {
  let h: Awaited<ReturnType<typeof buyerRequestDatabase>>, app: INestApplication;
  const password = 'Synthetic-password-123';
  const mail = { sendVerification: vi.fn(), sendReset: vi.fn(), sendOrderConfirmation: vi.fn(), sendSellerOrderNotification: vi.fn() };
  const http = () => request(app.getHttpServer());
  async function fixture() {
    const f = await h.fixture();
    const passwordHash = await argon2.hash(password);
    await h.db.user.updateMany({ where: { id: { in: [f.buyer.id, f.seller.id, f.outsider.id] } }, data: { passwordHash } });
    const login = async (email: string) => (await http().post('/api/auth/login').send({ email, password }).expect(200)).body.accessToken as string;
    return { ...f, token: await login(f.buyer.email), sellerToken: await login(f.seller.email), foreignToken: await login(f.outsider.email) };
  }
  function safe(response: { headers: Record<string, string>; body: unknown }) {
    expect(response.headers['cache-control']).toBe('no-store');
    const json = JSON.stringify(response.body);
    for (const field of ['addressSnapshot', 'phone', 'ciphertext', 'nonce', 'authTag', 'keyId', 'selectionId', 'deliveryAddressId', 'contentDigest', 'passwordHash']) expect(json).not.toContain(`"${field}"`);
  }
  beforeAll(async () => {
    h = await buyerRequestDatabase();
    const module = await Test.createTestingModule({ imports: [AppModule, await sandboxPurchaseModule(h.db, h.store, h.schema)] })
      .overrideProvider(PrismaService).useValue(h.db).overrideProvider(MailService).useValue(mail).compile();
    app = module.createNestApplication({ logger: false }); privatePurchaseHeaders(app); configureApp(app); await app.listen(0, '127.0.0.1');
  }, 60000);
  afterAll(async () => { await app?.close(); await h?.cleanup(); });
  beforeEach(() => app.get<ThrottlerStorageService>(ThrottlerStorage).onApplicationShutdown());
  it('production AppModule does not import test controller/module or policy', async () => {
    const source = await readFile('src/app.module.ts', 'utf8');
    expect(source).not.toContain('PurchaseRequests'); expect(source).not.toContain('sandboxPurchase');
    const module = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(PrismaService).useValue(h.db).overrideProvider(MailService).useValue(mail).compile();
    const productionShape = module.createNestApplication({ logger: false }); configureApp(productionShape); await productionShape.init();
    await request(productionShape.getHttpServer()).post('/api/purchase-requests').send({}).expect(404); await productionShape.close();
  });
  it('missing/invalid JWT denied with no-store before controller', async () => {
    safe(await http().get('/api/purchase-requests').expect(401)); safe(await http().get('/api/purchase-requests').set('Authorization', 'Bearer invalid').expect(401));
  });
  it('real buyer create/read/list/replay/cancel, no provider calls or allocation', async () => {
    const f = await fixture(); const response = await http().post('/api/purchase-requests').set('Authorization', `Bearer ${f.token}`).send(f.input).expect(201); safe(response);
    const id = response.body.id as string;
    safe(await http().get(`/api/purchase-requests/${id}`).set('Authorization', `Bearer ${f.token}`).expect(200));
    const list = await http().get('/api/purchase-requests?page=1&limit=1').set('Authorization', `Bearer ${f.token}`).expect(200); safe(list); expect(list.body.items).toHaveLength(1);
    const replay = await http().post('/api/purchase-requests').set('Authorization', `Bearer ${f.token}`).send(f.input).expect(201); expect(replay.body).toEqual(response.body);
    const cancelled = await http().post(`/api/purchase-requests/${id}/cancel`).set('Authorization', `Bearer ${f.token}`).send({}).expect(200); safe(cancelled); expect(cancelled.body.status).toBe('CANCELLED');
    expect(await h.db.order.count({ where: { userId: f.buyer.id } })).toBe(0); expect((await h.db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(2);
    expect(await h.db.transactionConsentEvent.count({ where: { purchaseRequestId: id } })).toBe(1); expect(mail.sendOrderConfirmation).not.toHaveBeenCalled();
  });
  it('foreign buyer/seller/ADMIN do not enumerate/read/cancel records', async () => {
    const f = await fixture(); const { body } = await http().post('/api/purchase-requests').set('Authorization', `Bearer ${f.token}`).send(f.input).expect(201);
    await h.db.user.update({ where: { id: f.outsider.id }, data: { role: 'ADMIN' } });
    for (const token of [f.foreignToken, f.sellerToken]) {
      safe(await http().get(`/api/purchase-requests/${body.id}`).set('Authorization', `Bearer ${token}`).expect(404));
      safe(await http().post(`/api/purchase-requests/${body.id}/cancel`).set('Authorization', `Bearer ${token}`).send({}).expect(404));
      const list = await http().get('/api/purchase-requests').set('Authorization', `Bearer ${token}`).expect(200); expect(list.body.items).toEqual([]);
    }
  });
  it('strict HTTP rejects coupon/THIRD_PARTY/forged fields/false consent/null owned address', async () => {
    const f = await fixture();
    for (const patch of [{ couponCode: '' }, { couponCode: null }, { couponCode: 'MAMI' }, { recipientKind: 'THIRD_PARTY' }, { selfDeclared: false }, { consentGiven: false },
      { policyVersion: 'unknown' }, { actorId: f.actor.id }, { consentedAt: new Date().toISOString() }, { total: 1 }, { phone: '0900000000' }, { expiresAt: 'future' }, { deliveryAddressId: null }]) {
      const r = await http().post('/api/purchase-requests').set('Authorization', `Bearer ${f.token}`).send({ ...f.input, ...patch }).expect(400); expect(r.headers['cache-control']).toBe('no-store');
    }
    await http().post('/api/purchase-requests?couponCode=').set('Authorization', `Bearer ${f.token}`).send(f.input).expect(400);
    await http().post(`/api/purchase-requests/${randomUUID()}/cancel`).set('Authorization', `Bearer ${f.token}`).send({ status: 'ACCEPTED' }).expect(400);
    expect(await h.db.purchaseRequest.count({ where: { buyerId: f.buyer.id } })).toBe(0);
  });
  it('foreign selection/Address denied without record creation', async () => {
    const f = await fixture(); const address = await h.db.address.create({ data: { userId: f.outsider.id, recipientName: 'Synthetic', phone: '0900000000', address: 'Synthetic street' } });
    await http().post('/api/purchase-requests').set('Authorization', `Bearer ${f.foreignToken}`).send(f.input).expect(404);
    await http().post('/api/purchase-requests').set('Authorization', `Bearer ${f.token}`).send({ ...f.input, deliveryAddressId: address.id }).expect(400);
    expect(await h.db.purchaseRequest.count({ where: { buyerId: f.buyer.id } })).toBe(0);
  });
  it('conflict and server expiry return safe owned state; no TTL renewal', async () => {
    const f = await fixture(); const { body } = await http().post('/api/purchase-requests').set('Authorization', `Bearer ${f.token}`).send(f.input).expect(201);
    safe(await http().post('/api/purchase-requests').set('Authorization', `Bearer ${f.token}`).send({ ...f.input, quantity: 2 }).expect(409));
    const conflict = await http().post('/api/purchase-requests').set('Authorization', `Bearer ${f.token}`).send({ ...f.input, requestKey: randomUUID() }).expect(409); expect(conflict.body.requestId).toBe(body.id);
    await h.connection.query(`UPDATE "${h.schema}"."PurchaseRequest" SET "createdAt"=timezone('UTC',CURRENT_TIMESTAMP)-interval '49 hours',"expiresAt"=timezone('UTC',CURRENT_TIMESTAMP)-interval '1 hour' WHERE id=$1`, [body.id]);
    const detail = await http().get(`/api/purchase-requests/${body.id}`).set('Authorization', `Bearer ${f.token}`).expect(200); expect(detail.body.status).toBe('EXPIRED'); safe(detail);
    const expire = await http().post(`/api/purchase-requests/${body.id}/cancel`).set('Authorization', `Bearer ${f.token}`).send({}).expect(200); expect(expire.body.status).toBe('EXPIRED');
    expect((await h.db.purchaseRequest.findUniqueOrThrow({ where: { id: body.id } })).status).toBe('EXPIRED');
  });
  it('revoked/suspended sessions cannot read private requests', async () => {
    const f = await fixture(); await h.db.session.updateMany({ where: { userId: f.buyer.id }, data: { revokedAt: new Date() } });
    safe(await http().get('/api/purchase-requests').set('Authorization', `Bearer ${f.token}`).expect(401));
    await h.db.user.update({ where: { id: f.outsider.id }, data: { suspendedAt: new Date() } }); safe(await http().get('/api/purchase-requests').set('Authorization', `Bearer ${f.foreignToken}`).expect(401));
  });
});
