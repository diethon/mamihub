// Development test harness only. Never import this file into the application.
import 'reflect-metadata';
import './network-isolation.mjs';
import { assertTestEnvironment, verifyTestDatabase } from './test-safety.mjs';
import { randomUUID } from 'node:crypto';
import argon2 from 'argon2';
import { Test } from '@nestjs/testing';
import { ThrottlerStorage } from '@nestjs/throttler';
import { configureApp } from '../dist/configure-app.js';
import { PrismaService } from '../dist/database/prisma.service.js';
import { MailService } from '../dist/modules/mail/mail.service.js';
import { VietnamLocationsService } from '../dist/modules/locations/vietnam-locations.service.js';
import { PhotonPlacesService } from '../dist/modules/locations/photon-places.service.js';
import { locationFixture, placesFixture } from './location-fixture.mjs';
import { AuthService } from '../dist/modules/auth/auth.service.js';
import { UploadsService, imageMime } from '../dist/modules/uploads/uploads.service.js';
assertTestEnvironment();
await verifyTestDatabase();
process.env.NODE_ENV = 'test';
process.env.FRONTEND_URL = 'http://127.0.0.1:4173';
process.env.JWT_ACCESS_SECRET = 'browser-test-access-secret-at-least-32-characters';
process.env.JWT_REFRESH_SECRET = 'browser-test-refresh-secret-at-least-32-characters';
const { AppModule } = await import('../dist/app.module.js');
const prefix = `browser-${randomUUID()}`;
const password = 'Mamihub-browser-test-123';
const messages = new Map();
let db;
let category;
let cleaned = false;
const mail = { sendVerification: async (email, code) => { messages.set(email, { code }); }, sendReset: async (email, token) => { messages.set(email, { token }); }, sendOrderConfirmation: async () => {}, sendSellerOrderNotification: async () => {} };
const fixture = await Test.createTestingModule({ imports: [AppModule] })
  .overrideProvider(VietnamLocationsService).useValue(locationFixture)
  .overrideProvider(PhotonPlacesService).useValue(placesFixture)
  .overrideProvider(MailService).useValue(mail)
  .overrideProvider(UploadsService).useValue({ upload: async (userId, files) => {
    if (!files.length || files.some(file => imageMime(file.buffer) !== file.mimetype)) throw new Error('Invalid fixture image');
    return Promise.all(files.map(file => db.upload.create({ data: { ownerId: userId, publicId: `${prefix}/${randomUUID()}`, url: `data:${file.mimetype};base64,${file.buffer.toString('base64')}` } })));
  } }).compile();
const app = fixture.createNestApplication({ logger: false });
configureApp(app);
await app.init();
db = app.get(PrismaService);
process.once('uncaughtException', async () => { console.error('Browser fixture initialization failed'); await cleanup(); await app.close(); process.exit(1); });
const users = {};
for (const [name, role] of [['buyer', 'USER'], ['seller', 'USER'], ['admin', 'ADMIN']]) {
  users[name] = await db.user.create({ data: { email: `${prefix}-${name}@example.com`, name: `Browser ${name}`, role, passwordHash: await argon2.hash(password), emailVerifiedAt: new Date() } });
}
category = await db.category.create({ data: { name: 'Browser category', slug: prefix } });
const upload = await db.upload.create({ data: { ownerId: users.seller.id, publicId: prefix, url: 'https://placehold.co/200x200/png' } });
const listings = {};
for (const [name, listingType, price] of [['sale', 'SALE', 100000], ['free', 'FREE_EXCHANGE', 0], ['chat', 'SALE', 100000], ['address', 'SALE', 100000]]) {
  listings[name] = await db.listing.create({ data: { slug: `${prefix}-${name}`, name: `${prefix}-${name}`, imageAlt: 'Browser listing', conditionDescription: 'Còn tốt', description: 'Browser test listing', categoryId: category.id, sellerId: users.seller.id, price, stock: 2, condition: 'GOOD', listingType, status: 'ACTIVE', location: 'Hà Nội', images: { create: { sortOrder: 0, uploadId: upload.id, url: upload.url, publicId: upload.publicId } } } });
}
await db.address.create({ data: { userId: users.buyer.id, recipientName: 'Browser Buyer', phone: '0901234567', address: '12 Test Street' } });
async function cleanup() {
  if (cleaned) return;
  await verifyTestDatabase();
  const ids = (await db.user.findMany({ where: { email: { startsWith: prefix } }, select: { id: true } })).map(user => user.id);
  const productIds = (await db.listing.findMany({ where: { sellerId: { in: ids } }, select: { id: true } })).map(row => row.id);
  // Never use a hosted database. Other sandbox suites may reference fixtures;
  // archive rather than deleting records outside this fixture's ownership.
  const externalFavorites = await db.favorite.count({ where: { productId: { in: productIds }, userId: { notIn: ids } } });
  const externalChats = await db.conversation.count({ where: { OR: [{productId: {in: productIds}}, {participants: {some: {userId: {in: ids}}}}], participants: {some: {userId: {notIn: ids}}} } });
  if (externalFavorites || externalChats) {
    await db.$transaction([
      db.listing.updateMany({ where: { id: { in: productIds } }, data: { status: 'HIDDEN', deletedAt: new Date() } }),
      db.category.updateMany({ where: { slug: { startsWith: prefix } }, data: { hidden: true } }),
      db.session.updateMany({ where: { userId: { in: ids } }, data: { revokedAt: new Date() } }),
      db.user.updateMany({ where: { id: { in: ids } }, data: { suspendedAt: new Date() } }),
    ]);
    cleaned = true;
    return;
  }
  await db.conversation.deleteMany({ where: { participants: {some: {userId: {in: ids}}, every: {userId: {in: ids}}} } });
  await db.report.deleteMany({ where: { reporterId: { in: ids } } });
  await db.exchangeRequest.deleteMany({ where: { OR: [{ requesterId: { in: ids } }, { productId: { in: productIds } }] } });
  await db.orderItem.deleteMany({ where: { order: { userId: { in: ids } } } });
  await db.order.deleteMany({ where: { userId: { in: ids } } });
  await db.cartItem.deleteMany({ where: { userId: { in: ids } } });
  await db.favorite.deleteMany({ where: { userId: { in: ids } } });
  await db.listingImage.deleteMany({ where: { listingId: { in: productIds } } });
  await db.listing.deleteMany({ where: { id: { in: productIds } } });
  await db.user.updateMany({ where: { id: { in: ids } }, data: { avatarUploadId: null } });
  await db.upload.deleteMany({ where: { ownerId: { in: ids } } });
  await db.address.deleteMany({ where: { userId: { in: ids } } });
  await db.user.deleteMany({ where: { id: { in: ids } } });
  if (category) await db.category.deleteMany({ where: { slug: { startsWith: prefix } } });
  cleaned = true;
}
const server = app.getHttpAdapter().getInstance();
server.post('/__test__/reset-throttle', (_request, response) => {
  app.get(ThrottlerStorage).onApplicationShutdown();
  response.json({ reset: true });
});
server.get('/__test__/fixture', (_request, response) => response.json({ prefix, password, users: Object.fromEntries(Object.entries(users).map(([name, user]) => [name, { id: user.id, email: user.email }])), categoryId: category.id, saleId: listings.sale.id, freeId: listings.free.id, chatId: listings.chat.id, addressId: listings.address.id }));
server.get('/__test__/mail/:email', (request, response) => response.json(request.params.email.startsWith(prefix) ? messages.get(request.params.email) ?? {} : {}));
server.get('/__test__/token/:role', async (request, response) => {
  const user = users[request.params.role];
  if (!user) return response.sendStatus(404);
  response.json(await app.get(AuthService).login({ email: user.email, password }));
});
server.post('/__test__/cleanup', async (_request, response) => { await cleanup(); response.json({ cleaned: true }); });
await app.listen(3100, '127.0.0.1');
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => { await cleanup(); await app.close(); process.exit(0); });
console.log('Mamihub browser test API ready on loopback port 3100');
