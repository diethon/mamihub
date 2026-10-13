import { randomBytes, randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { ContactCrypto } from '../src/modules/private-contact/contact-crypto.js';
import { PrivateContactStore } from '../src/modules/private-contact/private-contact.store.js';
import { PurchaseRequestsService } from '../src/modules/purchase-requests/purchase-requests.service.js';
import { PurchaseQuotesService } from '../src/modules/purchase-requests/purchase-quotes.service.js';
import { CONTACT_POLICY_VERSION } from '../src/modules/private-contact/consent-policy.js';
import { syntheticCapturePolicy } from './sandbox-purchase-requests.module.js';
import { migrateFixtureSchema } from './migration-fixture.js';
import { verifyTestDatabase } from './test-safety.mjs';

export async function buyerRequestDatabase() {
  await verifyTestDatabase();
  const connectionString = process.env.ORDER_TEST_DATABASE_URL;
  if (!connectionString) throw new Error('Sandbox target missing');
  const schema = `order_test_${randomUUID().replaceAll('-', '')}`;
  const connection = new Client({ connectionString }); await connection.connect(); await migrateFixtureSchema(connection, schema);
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString, application_name: schema }, { schema }) });
  const store = new PrivateContactStore(new ContactCrypto(new Map([['synthetic-v1', randomBytes(32)]]), 'synthetic-v1'));
  const policy = await syntheticCapturePolicy();
  const service = new PurchaseRequestsService(db, store, policy, schema);
  const quotes = new PurchaseQuotesService(db, store, policy, schema);
  async function fixture() {
    const key = randomUUID();
    const [buyer, seller, outsider] = await Promise.all(['buyer', 'seller', 'outsider'].map(name => db.user.create({ data: { email: `${key}-${name}@example.test`, name, emailVerifiedAt: new Date() } })));
    const actor = { id: buyer.id, role: buyer.role };
    const category = await db.category.create({ data: { name: key, slug: key } });
    const listing = await db.listing.create({ data: { name: 'Synthetic', slug: key, price: 100000, stock: 2, categoryId: category.id, sellerId: seller.id,
      status: 'ACTIVE', condition: 'GOOD', conditionDescription: 'Synthetic', imageAlt: 'Synthetic', location: 'Synthetic' } });
    const selection = await service.stageBuyerSelection(actor, { name: 'Synthetic buyer', phone: '0900000000', requiresDeliveryAddress: false });
    const input = { listingId: listing.id, quantity: 1, requestKey: randomUUID(), selectionId: selection.id, selectionVersion: selection.version,
      recipientKind: 'SELF' as const, selfDeclared: true as const, consentGiven: true as const, policyVersion: CONTACT_POLICY_VERSION };
    return { buyer, seller, outsider, actor, category, listing, selection, input };
  }
  async function cleanup() {
    await verifyTestDatabase(); await db.$disconnect();
    if (!/^order_test_[a-f0-9]{32}$/.test(schema)) throw new Error('Unsafe cleanup');
    await connection.query(`DROP SCHEMA "${schema}" CASCADE`); await connection.end();
  }
  return { db, store, service, quotes, schema, connectionString, connection, fixture, cleanup };
}
