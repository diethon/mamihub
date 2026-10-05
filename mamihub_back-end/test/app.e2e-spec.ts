import { VietnamLocationsService } from '../src/modules/locations/vietnam-locations.service.js';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { io, type Socket } from 'socket.io-client';
import * as argon2 from 'argon2';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { MailService } from '../src/modules/mail/mail.service.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { completeOpenApi } from '../src/common/openapi.js';

interface Tokens { accessToken: string; refreshToken: string; user: { id: string } }
describe('Mamihub HTTP/database flows', () => {
  let app: INestApplication;
  let db: PrismaService;
  let buyer: Tokens;
  let seller: Tokens;
  let admin: Tokens;
  let outsider: Tokens;
  let categoryId: string;
  let listingId: string;
  let addressId: string;
  const prefix = `e2e-${randomUUID()}`;
  const password = 'Mamihub-test-password-123';
  const createdUsers: string[] = [];
  const mail = { sendVerification: vi.fn(async (_email: string, _code: string) => {}), sendReset: vi.fn(async (_email: string, _token: string) => {}) };
  const http = () => request(app.getHttpServer());
  const auth = (tokens: Tokens) => `Bearer ${tokens.accessToken}`;
  async function renewFixtureSessions() {
    await db.user.update({ where: { id: seller.user.id }, data: { suspendedAt: null } });
    const service = app.get(AuthService);
    buyer = await service.login({ email: `${prefix}-buyer@example.com`, password });
    seller = await service.login({ email: `${prefix}-seller@example.com`, password });
    outsider = await service.login({ email: `${prefix}-outsider@example.com`, password });
  }
  beforeAll(async () => {
    const fixture = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(MailService).useValue(mail).overrideProvider(VietnamLocationsService).useValue({ provinces: async () => [{code:'01',name:'Hanoi'}], wards: async () => [{code:'00004',name:'Ba Dinh',provinceCode:'01'}], validate: async (p: string, w: string) => { if(p !== '01' || w !== '00004') throw new Error('Invalid fixture code'); return {provinceCode:p,provinceName:'Hanoi',wardCode:w,wardName:'Ba Dinh'}; } }).compile();
    app = fixture.createNestApplication({ logger: false });
    configureApp(app);
    SwaggerModule.setup('api/docs', app, completeOpenApi(SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Mamihub API').setVersion('1.0').addBearerAuth().build())));
    await app.listen(0, '127.0.0.1');
    db = app.get(PrismaService);
    for (const [name, role] of [['buyer', 'USER'], ['seller', 'USER'], ['admin', 'ADMIN'], ['outsider', 'USER']] as const) {
      const user = await db.user.create({ data: { email: `${prefix}-${name}@example.com`, name, role, passwordHash: await argon2.hash(password), emailVerifiedAt: new Date() } });
      createdUsers.push(user.id);
      const response = await http().post('/api/auth/login').send({ email: user.email, password }).expect(200);
      const tokens = response.body as Tokens;
      if (name === 'buyer') buyer = tokens;
      if (name === 'seller') seller = tokens;
      if (name === 'admin') admin = tokens;
      if (name === 'outsider') outsider = tokens;
    }
    const category = await http().post('/api/admin/categories').set('Authorization', auth(admin)).send({ name: prefix, slug: prefix }).expect(201);
    categoryId = (category.body as { id: string }).id;
    const address = await http().post('/api/addresses').set('Authorization', auth(buyer)).send({ recipientName: 'Buyer', phone: '0901234567', provinceCode: '01', wardCode: '00004', addressLine: '12 Test Street' }).expect(201);
    addressId = (address.body as { id: string }).id;
  });
  afterAll(async () => {
    // Cleanup only records created by this suite; no reset/truncate.
    if (db && createdUsers.length) {
      const listingIds = (await db.listing.findMany({ where: { sellerId: { in: createdUsers } }, select: { id: true } })).map(row => row.id);
      await db.conversation.deleteMany({ where: { participants: { some: { userId: { in: createdUsers } }, every: { userId: { in: createdUsers } } } } });
      await db.report.deleteMany({ where: { reporterId: { in: createdUsers } } });
      await db.exchangeRequest.deleteMany({ where: { requesterId: { in: createdUsers } } });
      await db.orderItem.deleteMany({ where: { order: { userId: { in: createdUsers } } } });
      await db.order.deleteMany({ where: { userId: { in: createdUsers } } });
      await db.cartItem.deleteMany({ where: { userId: { in: createdUsers } } });
      await db.favorite.deleteMany({ where: { userId: { in: createdUsers } } });
      await db.listingImage.deleteMany({ where: { listingId: { in: listingIds } } });
      await db.listing.deleteMany({ where: { id: { in: listingIds } } });
      await db.user.updateMany({where: {id: {in: createdUsers}}, data: {avatarUploadId: null}});
      await db.upload.deleteMany({ where: { ownerId: { in: createdUsers } } });
      await db.address.deleteMany({ where: { userId: { in: createdUsers } } });
      await db.user.deleteMany({ where: { id: { in: createdUsers } } });
      if (categoryId) await db.category.delete({ where: { id: categoryId } });
    }
    await app?.close();
  });
  it('enforces auth, roles, safe projection and strict validation', async () => {
    await http().get('/api/cart').expect(401);
    await http().get('/api/admin/stats').set('Authorization', auth(buyer)).expect(403);
    const profile = await http().get(`/api/users/${buyer.user.id}`).expect(200);
    expect(profile.body).not.toHaveProperty('email');
    expect(profile.body).not.toHaveProperty('passwordHash');
    await http().patch('/api/users/me').set('Authorization', auth(buyer)).send({ role: 'ADMIN' }).expect(400);
    await http().patch(`/api/addresses/${addressId}`).set('Authorization', auth(outsider)).send({ recipientName: 'Intruder', phone: '0901234567', provinceCode: '01', wardCode: '00004', addressLine: '12 Test Street' }).expect(404);
  });
  it('publishes the runtime request/response contract and enables table RLS', async () => {
    const response = await http().get('/api/docs-json').expect(200);
    const document = response.body as { info: { title: string }; paths: Record<string, { get?: { responses: Record<string, { content?: unknown }> } }>; components: { schemas: Record<string, { properties: Record<string, unknown> }> } };
    expect(document.info.title).toBe('Mamihub API');
    expect(document.paths['/api/products'].get?.responses['200'].content).toBeDefined();
    expect(document.components.schemas.Product.properties).toHaveProperty('stock');
    expect(document.components.schemas.PublicUser.properties).not.toHaveProperty('email');
    expect(document.components.schemas.PublicUser.properties).not.toHaveProperty('passwordHash');
    const security = await db.$queryRaw<{ enabled: boolean }[]>`SELECT relrowsecurity AS enabled FROM pg_class WHERE relname IN ('User','Listing','Session','Order','PasswordReset') AND relnamespace=current_schema()::regnamespace`;
    expect(security).toHaveLength(5);
    expect(security.every(table => table.enabled)).toBe(true);
  });
  it('creates PENDING listings and requires owner edits and admin approval', async () => {
    const upload = await db.upload.create({ data: { ownerId: seller.user.id, url: 'https://example.com/e2e.png', publicId: prefix } });
    const response = await http().post('/api/products').set('Authorization', auth(seller)).send({ name: `${prefix} listing`, description: 'Test listing', categoryId, price: 100000, stock: 1, condition: 'GOOD', listingType: 'SALE', location: 'Hà Nội', uploadIds: [upload.id] }).expect(201);
    listingId = (response.body as { id: string }).id;
    expect(response.body).toMatchObject({ status: 'PENDING', sellerId: seller.user.id });
    await http().get(`/api/products/${listingId}`).expect(404);
    await http().patch(`/api/products/${listingId}`).set('Authorization', auth(outsider)).send({ name: 'Unauthorized change' }).expect(404);
    await http().patch(`/api/products/${listingId}`).set('Authorization', auth(seller)).send({ status: 'ACTIVE' }).expect(400);
    const updated = await http().patch(`/api/products/${listingId}`).set('Authorization', auth(seller)).send({ name: `${prefix} updated listing` }).expect(200);
    expect(updated.body).toMatchObject({ price: 100000, stock: 1, allowCod: true, listingType: 'SALE', status: 'PENDING' });
    await http().patch(`/api/admin/products/${listingId}`).set('Authorization', auth(admin)).send({ status: 'ACTIVE' }).expect(200);
    await http().get(`/api/products/${listingId}`).expect(200);
    const filtered = await http().get(`/api/products?category=${categoryId}&condition=GOOD,NEW&search=${prefix}`).expect(200);
    expect((filtered.body as { total: number }).total).toBe(1);
    const bySlug = await http().get(`/api/products?category=${prefix}&search=${prefix}`).expect(200);
    expect((bySlug.body as { total: number }).total).toBe(1);
  });
  it('uses unique favorites and server prices and rejects forged totals', async () => {
    await http().put(`/api/favorites/${listingId}`).set('Authorization', auth(buyer)).expect(200);
    await http().put(`/api/favorites/${listingId}`).set('Authorization', auth(buyer)).expect(200);
    expect(await db.favorite.count({ where: { userId: buyer.user.id, productId: listingId } })).toBe(1);
    await http().put(`/api/cart/items/${listingId}`).set('Authorization', auth(seller)).send({ quantity: 1 }).expect(409);
    await http().put(`/api/cart/items/${listingId}`).set('Authorization', auth(buyer)).send({ quantity: 2 }).expect(409);
    await http().put(`/api/cart/items/${listingId}`).set('Authorization', auth(buyer)).send({ quantity: 1, price: 1 }).expect(400);
    await http().put(`/api/cart/items/${listingId}`).set('Authorization', auth(buyer)).send({ quantity: 1 }).expect(200);
    const quote = await http().post('/api/cart/quote').set('Authorization', auth(buyer)).send({ productIds: [listingId] }).expect(200);
    expect(quote.body).toMatchObject({ subtotal: 100000, shipping: 30000, total: 130000 });
    await http().post('/api/orders').set('Authorization', auth(buyer)).send({ addressId, productIds: [listingId], paymentMethod: 'COD', total: 1 }).expect(400);
  });
  it('prevents overselling under concurrent checkout and preserves snapshots', async () => {
    await http().put(`/api/cart/items/${listingId}`).set('Authorization', auth(outsider)).send({ quantity: 1 }).expect(200);
    const address = await db.address.create({ data: { userId: outsider.user.id, recipientName: 'Outsider', phone: '0901234567', address: 'Test address' } });
    const responses = await Promise.all([
      http().post('/api/orders').set('Authorization', auth(buyer)).send({ addressId, productIds: [listingId], paymentMethod: 'COD' }),
      http().post('/api/orders').set('Authorization', auth(outsider)).send({ addressId: address.id, productIds: [listingId], paymentMethod: 'COD' }),
    ]);
    expect(responses.map(response => response.status).sort()).toEqual([201, 409]);
    const result = responses.find(response => response.status === 201)?.body as { id: string; userId: string; items: { unitPrice: number }[] };
    expect(result.items[0].unitPrice).toBe(100000);
    const product = await db.listing.findUniqueOrThrow({ where: { id: listingId } });
    expect(product.stock).toBe(0);
    expect(product.status).toBe('SOLD');
    expect(await db.cartItem.count({ where: { userId: result.userId, productId: listingId } })).toBe(0);
    await http().get(`/api/orders/${result.id}`).set('Authorization', auth(result.userId === buyer.user.id ? outsider : buyer)).expect(404);
  });
  it('keeps free listings outside checkout and enforces a single accepted exchange', async () => {
    const upload = await db.upload.findFirstOrThrow({ where: { ownerId: seller.user.id } });
    const listing = await http().post('/api/products').set('Authorization', auth(seller)).send({ name: `${prefix} free`, description: '', categoryId, price: 0, condition: 'GOOD', listingType: 'FREE_EXCHANGE', location: 'Hà Nội', uploadIds: [upload.id] }).expect(201);
    const freeId = (listing.body as { id: string }).id;
    await http().patch(`/api/admin/products/${freeId}`).set('Authorization', auth(admin)).send({ status: 'ACTIVE' }).expect(200);
    await http().put(`/api/cart/items/${freeId}`).set('Authorization', auth(buyer)).send({ quantity: 1 }).expect(409);
    await http().post('/api/exchanges').set('Authorization', auth(seller)).send({ productId: freeId }).expect(403);
    const ids: string[] = [];
    for (const person of [buyer, outsider]) {
      const response = await http().post('/api/exchanges').set('Authorization', auth(person)).send({ productId: freeId }).expect(201);
      ids.push((response.body as { id: string }).id);
    }
    await http().patch(`/api/exchanges/${ids[0]}`).set('Authorization', auth(buyer)).send({ status: 'ACCEPTED' }).expect(403);
    const outcomes = await Promise.all(ids.map(id => http().patch(`/api/exchanges/${id}`).set('Authorization', auth(seller)).send({ status: 'ACCEPTED' })));
    expect(outcomes.map(response => response.status).sort()).toEqual([200, 409]);
    const acceptedId = (outcomes.find(response => response.status === 200)?.body as { id: string }).id;
    await http().patch(`/api/exchanges/${acceptedId}`).set('Authorization', auth(seller)).send({ status: 'COMPLETED' }).expect(200);
    await http().post('/api/exchanges').set('Authorization', auth(buyer)).send({ productId: freeId }).expect(404);
  });
  it('persists reports and enforces admin-only reversible moderation', async () => {
    const response = await http().post('/api/reports').set('Authorization', auth(buyer)).send({ userId: seller.user.id, reason: 'OTHER', description: 'Test moderation' }).expect(201);
    const reportId = (response.body as { id: string }).id;
    await http().post('/api/reports').set('Authorization', auth(buyer)).send({ userId: seller.user.id, productId: listingId, reason: 'OTHER' }).expect(400);
    await http().patch(`/api/admin/reports/${reportId}`).set('Authorization', auth(buyer)).send({ status: 'REVIEWED' }).expect(403);
    await http().patch(`/api/admin/reports/${reportId}`).set('Authorization', auth(admin)).send({ status: 'REVIEWED' }).expect(200);
    await http().patch(`/api/admin/users/${seller.user.id}`).set('Authorization', auth(admin)).send({ suspended: true }).expect(200);
    await http().get('/api/users/me').set('Authorization', auth(seller)).expect(401);
    await http().patch(`/api/admin/users/${seller.user.id}`).set('Authorization', auth(admin)).send({ suspended: false }).expect(200);
    await http().get('/api/users/me').set('Authorization', auth(seller)).expect(401);
    await http().post('/api/auth/google').send({ credential: 'forged-google-token-without-valid-signature' }).expect(401);
  });
  it('rotates refresh tokens, detects reuse and revokes access on logout', async () => {
    const rotated = await http().post('/api/auth/refresh').send({ token: buyer.refreshToken }).expect(200);
    const next = rotated.body as Tokens;
    expect(next.refreshToken).not.toBe(buyer.refreshToken);
    await http().post('/api/auth/refresh').send({ token: buyer.refreshToken }).expect(401);
    await http().get('/api/users/me').set('Authorization', auth(next)).expect(401);
    await http().post('/api/auth/logout').send({ token: outsider.refreshToken }).expect(200);
    await http().get('/api/users/me').set('Authorization', auth(outsider)).expect(401);
  });
  it('verifies one-use email codes, enforces cooldown and resets passwords', async () => {
    const email = `${prefix}-register@example.com`;
    const registered = await http().post('/api/auth/register').send({ email, name: 'New member', password }).expect(201);
    createdUsers.push((registered.body as { user: { id: string } }).user.id);
    const code = mail.sendVerification.mock.calls.at(-1)?.[1];
    expect(code).toMatch(/^\d{6}$/);
    await expect(app.get(AuthService).login({ email, password })).rejects.toThrow('Invalid credentials');
    await http().post('/api/auth/resend-verification').send({ email }).expect(429);
    await http().post('/api/auth/verify-email').send({ email, code }).expect(200);
    await http().post('/api/auth/verify-email').send({ email, code }).expect(400);
    const login = await http().post('/api/auth/login').send({ email, password }).expect(200);
    await http().post('/api/auth/forgot-password').send({ email }).expect(200);
    const token = mail.sendReset.mock.calls.at(-1)?.[1];
    await http().post('/api/auth/reset-password').send({ token, password: `${password}-new` }).expect(200);
    await http().post('/api/auth/reset-password').send({ token, password: `${password}-new` }).expect(400);
    await http().get('/api/users/me').set('Authorization', auth(login.body as Tokens)).expect(401);
    await http().post('/api/auth/login').send({ email, password }).expect(401);
    await expect(app.get(AuthService).login({ email, password })).rejects.toThrow('Invalid credentials');
  });
  it('commits wrong verification attempts and locks a code after five failures', async () => {
    const email = `${prefix}-attempts@example.com`;
    const service = app.get(AuthService);
    const registered = await service.register({ email, name: 'Attempts user', password });
    createdUsers.push(registered.user.id);
    const code = mail.sendVerification.mock.calls.at(-1)?.[1];
    if (!code) throw new Error('Missing verification fixture');
    const wrong = code === '123456' ? '654321' : '123456';
    for (let attempt = 0; attempt < 5; attempt++) await expect(service.verifyEmail(email, wrong)).rejects.toThrow('Invalid, used or expired');
    expect((await db.emailVerification.findFirstOrThrow({ where: { userId: registered.user.id } })).attempts).toBe(5);
    await expect(service.verifyEmail(email, code)).rejects.toThrow('Invalid, used or expired');
    expect((await db.user.findUniqueOrThrow({ where: { id: registered.user.id } })).emailVerifiedAt).toBeNull();
  });
  it('isolates saved addresses and serializes concurrent default changes', async () => {
    await renewFixtureSessions();
    const values = { recipientName: 'Buyer Two', phone: '+84 901 234 567', provinceCode: '01', wardCode: '00004', addressLine: '22 Test Street', isDefault: true };
    const responses = await Promise.all([http().post('/api/addresses').set('Authorization', auth(buyer)).send(values).expect(201), http().post('/api/addresses').set('Authorization', auth(buyer)).send({ ...values, addressLine: '33 Test Street' }).expect(201)]);
    expect(await db.address.count({ where: { userId: buyer.user.id, isDefault: true, deletedAt: null } })).toBe(1);
    expect(responses[0].body).toMatchObject({ phone: '0901234567', provinceCode: '01', wardCode: '00004' });
    const id = (responses[0].body as { id: string }).id;
    await http().patch(`/api/addresses/${id}/default`).set('Authorization', auth(outsider)).expect(404);
    await http().delete(`/api/addresses/${id}`).set('Authorization', auth(outsider)).expect(404);
    await http().patch(`/api/addresses/${id}/default`).set('Authorization', auth(buyer)).expect(200);
    await http().delete(`/api/addresses/${id}`).set('Authorization', auth(buyer)).expect(200);
    expect(await db.address.count({ where: { userId: buyer.user.id, isDefault: true, deletedAt: null } })).toBe(1);
    await http().post('/api/addresses').set('Authorization', auth(buyer)).send({ ...values, phone: '1234' }).expect(400);
    await http().post('/api/addresses').set('Authorization', auth(buyer)).send({ ...values, recipientName: '   ' }).expect(400);
    const publicUser = await http().get(`/api/users/${buyer.user.id}`).expect(200);
    expect(publicUser.body).not.toHaveProperty('addresses'); expect(publicUser.body).not.toHaveProperty('phone');
  });
  it('persists private chat, rejects impersonation, handles unread/read and latest sorting', async () => {
    await http().post('/api/chat/conversations').set('Authorization', auth(buyer)).send({ participantId: buyer.user.id }).expect(400);
    const create = () => http().post('/api/chat/conversations').set('Authorization', auth(buyer)).send({ participantId: seller.user.id, productId: listingId }).expect(201);
    const concurrent = await Promise.all([create(), create()]);
    expect(concurrent[0].body.id).toBe(concurrent[1].body.id);
    const first = concurrent[0]; const id = (first.body as { id: string }).id;
    expect((await create()).body.id).toBe(id);
    await http().get(`/api/chat/conversations/${id}/messages`).set('Authorization', auth(outsider)).expect(404);
    await http().post(`/api/chat/conversations/${id}/messages`).set('Authorization', auth(outsider)).send({ type: 'TEXT', content: 'intruder', clientId: randomUUID() }).expect(404);
    await http().patch(`/api/chat/conversations/${id}/read`).set('Authorization', auth(outsider)).send({}).expect(404);
    await http().post(`/api/chat/conversations/${id}/messages`).set('Authorization', auth(buyer)).send({ type: 'TEXT', content: 'forged', senderId: seller.user.id, clientId: randomUUID() }).expect(400);
    await http().post(`/api/chat/conversations/${id}/messages`).set('Authorization', auth(buyer)).send({ type: 'TEXT', content: '  ', clientId: randomUUID() }).expect(400);
    await http().post('/api/chat/conversations').set('Authorization', auth(buyer)).send({ participantId: outsider.user.id }).expect(201);
    const requestBody = { type: 'TEXT', content: '  Hello <script>alert(1)</script>  ', clientId: randomUUID() };
    const sent = await http().post(`/api/chat/conversations/${id}/messages`).set('Authorization', auth(buyer)).send(requestBody).expect(201);
    expect((await http().post(`/api/chat/conversations/${id}/messages`).set('Authorization', auth(buyer)).send(requestBody).expect(201)).body.id).toBe(sent.body.id);
    expect(await db.chatMessage.count({ where: { conversationId: id } })).toBe(1);
    const list = await http().get('/api/chat/conversations').set('Authorization', auth(seller)).expect(200);
    expect(list.body.items[0]).toMatchObject({ id, unreadCount: 1 });
    expect(list.body.items[0].participants[0].user).not.toHaveProperty('email');
    await http().patch(`/api/chat/conversations/${id}/read`).set('Authorization', auth(seller)).send({ messageId: sent.body.id }).expect(200);
    expect((await http().get('/api/chat/unread').set('Authorization', auth(seller)).expect(200)).body.unreadCount).toBe(0);
    const upload = await db.upload.create({ data: { ownerId: buyer.user.id, publicId: `${prefix}/chat`, url: 'https://example.com/chat.webp' } });
    await http().patch('/api/users/me').set('Authorization', auth(seller)).send({ avatarUploadId: upload.id }).expect(400);
    await http().patch('/api/users/me').set('Authorization', auth(buyer)).send({ avatarUploadId: upload.id }).expect(200);
    const profile = await http().patch('/api/users/me').set('Authorization', auth(buyer)).send({ provinceCode: '01', wardCode: '00004' }).expect(200);
    expect(profile.body).toMatchObject({ provinceCode: '01', wardCode: '00004', location: 'Ba Dinh, Hanoi' });
    await http().delete(`/api/uploads/images/${upload.id}`).set('Authorization', auth(buyer)).expect(409);
    await http().post(`/api/chat/conversations/${id}/messages`).set('Authorization', auth(seller)).send({ type: 'IMAGE', uploadId: upload.id, clientId: randomUUID() }).expect(400);
    await http().post(`/api/chat/conversations/${id}/messages`).set('Authorization', auth(buyer)).send({ type: 'IMAGE', uploadId: upload.id, clientId: randomUUID() }).expect(201);
    const history = await http().get(`/api/chat/conversations/${id}/messages?limit=1`).set('Authorization', auth(seller)).expect(200);
    expect(history.body.items[0].type).toBe('IMAGE'); expect(history.body.nextCursor).toBeTruthy();
    const older = await http().get(`/api/chat/conversations/${id}/messages?limit=1&cursor=${history.body.nextCursor}`).set('Authorization', auth(seller)).expect(200);
    expect(older.body.items[0].id).toBe(sent.body.id);
    expect((await http().get('/api/chat/conversations').set('Authorization', auth(buyer)).expect(200)).body.items[0].id).toBe(id);
  });
  it('authenticates sockets, delivers only committed messages and disconnects locked users', async () => {
    await renewFixtureSessions();
    const sockets: Socket[] = [];
    const url = `${await app.getUrl()}/chat`;
    const connect = (accessToken?: string) => { const socket = io(url, { transports: ['websocket'], auth: { token: accessToken }, reconnection: false, autoConnect: false }); sockets.push(socket); return socket; };
    try {
      const anonymous = connect();
      const denied = new Promise<void>((resolve, reject) => { anonymous.once('connect_error', () => resolve()); anonymous.once('connect', () => reject(new Error('Anonymous connected'))); }); anonymous.connect(); await denied;
      const receiver = connect(seller.accessToken);
      const connected = new Promise<void>(resolve => receiver.once('connect', () => resolve())); receiver.connect(); await connected;
      const row = await app.get(AuthService).login({ email: `${prefix}-buyer@example.com`, password });
      const convo = await http().post('/api/chat/conversations').set('Authorization', `Bearer ${row.accessToken}`).send({ participantId: seller.user.id }).expect(201);
      const received = new Promise<{ id: string }>(resolve => receiver.once('message.new', resolve));
      const sent = await http().post(`/api/chat/conversations/${convo.body.id}/messages`).set('Authorization', `Bearer ${row.accessToken}`).send({ type: 'TEXT', content: 'Realtime persisted', clientId: randomUUID() }).expect(201);
      const event = await received; expect(event.id).toBe(sent.body.id); expect(await db.chatMessage.findUnique({ where: { id: event.id } })).toBeTruthy();
      const disconnected = new Promise<void>(resolve => receiver.once('disconnect', () => resolve()));
      await db.user.update({ where: { id: seller.user.id }, data: { suspendedAt: new Date() } });
      receiver.emit('typing', { conversationId: convo.body.id, active: true }); await disconnected;
      await http().get('/api/chat/conversations').set('Authorization', auth(seller)).expect(401);
    } finally { sockets.forEach(socket => socket.disconnect()); await db.user.update({ where: { id: seller.user.id }, data: { suspendedAt: null } }); }
  });
  it('searches admin users and changes password with session revocation', async () => {
    const users = await http().get(`/api/admin/users?search=${prefix}-buyer&limit=1`).set('Authorization', auth(admin)).expect(200);
    expect(users.body.total).toBe(1); expect(users.body.items[0].id).toBe(buyer.user.id);
    await http().patch('/api/auth/change-password').send({ currentPassword: password, newPassword: `${password}-changed` }).expect(401);
    await http().patch('/api/auth/change-password').set('Authorization', auth(buyer)).send({ currentPassword: 'wrong-password', newPassword: `${password}-changed` }).expect(400);
    await http().patch('/api/auth/change-password').set('Authorization', auth(buyer)).send({ currentPassword: password, newPassword: `${password}-changed` }).expect(200);
    await http().get('/api/users/me').set('Authorization', auth(buyer)).expect(401);
    await expect(app.get(AuthService).login({ email: `${prefix}-buyer@example.com`, password })).rejects.toThrow();
    expect((await app.get(AuthService).login({ email: `${prefix}-buyer@example.com`, password: `${password}-changed` })).user.id).toBe(buyer.user.id);
  });
});
