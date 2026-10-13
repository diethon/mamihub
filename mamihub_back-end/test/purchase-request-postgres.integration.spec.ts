import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { orderView } from '../src/common/serializers.js';
import { migrateFixtureSchema } from './migration-fixture.js';
import { verifyTestDatabase } from './test-safety.mjs';

const connectionString = process.env.ORDER_TEST_DATABASE_URL;
describe.skipIf(!connectionString)('PurchaseRequest core schema on full PostgreSQL migration history', () => {
  const schema = `order_test_${randomUUID().replaceAll('-', '')}`;
  let connection: Client;
  let db: PrismaClient;
  async function dropOwnedSchema(client: Client, target: string) {
    await verifyTestDatabase();
    if (!/^order_test_[a-f0-9]{32}$/.test(target)) throw new Error('Unsafe cleanup target');
    await client.query(`DROP SCHEMA IF EXISTS "${target}" CASCADE`);
  }
  beforeAll(async () => {
    await verifyTestDatabase();
    connection = new Client({ connectionString });
    await connection.connect();
    await migrateFixtureSchema(connection, schema);
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString }, { schema }) });
  }, 60000);
  afterAll(async () => {
    await verifyTestDatabase();
    await db?.$disconnect();
    if (connection) {
      await dropOwnedSchema(connection, schema);
      await connection.end();
    }
  });
  async function fixture() {
    const key = randomUUID();
    const [buyer, buyer2, seller, seller2] = await Promise.all(['buyer', 'buyer2', 'seller', 'seller2'].map(name =>
      db.user.create({ data: { email: `${name}-${key}@example.test`, name } })));
    const category = await db.category.create({ data: { name: key, slug: key } });
    const listing = await db.listing.create({ data: { slug: key, name: 'Schema fixture', price: 100000, stock: 2,
      sellerId: seller.id, categoryId: category.id, imageAlt: 'Fixture', condition: 'GOOD', conditionDescription: 'Fixture', location: 'Fixture', status: 'ACTIVE' } });
    const address = await db.address.create({ data: { userId: buyer.id, recipientName: 'Synthetic recipient', phone: '0900000000', address: 'Synthetic address' } });
    return { buyer, buyer2, seller, seller2, listing, address };
  }
  type Fixture = Awaited<ReturnType<typeof fixture>>;
  function data(f: Fixture) {
    return { buyerId: f.buyer.id, sellerId: f.seller.id, listingId: f.listing.id, quantity: 1,
      requestKey: randomUUID(), creationFingerprint: 'a'.repeat(64), unitPrice: 100000, productName: 'Schema fixture' };
  }
  async function rejectedUpdate(id: string, clause: string, values: unknown[], code = '23514') {
    const before = await db.purchaseRequest.findUniqueOrThrow({ where: { id } });
    await connection.query('BEGIN');
    try {
      await expect(connection.query(`UPDATE "PurchaseRequest" SET ${clause} WHERE id=$1`, [id, ...values])).rejects.toMatchObject({ code });
    } finally { await connection.query('ROLLBACK'); }
    expect(await db.purchaseRequest.findUniqueOrThrow({ where: { id } })).toEqual(before);
  }
  async function confirmed(f: Fixture, meeting = true) {
    const request = await db.purchaseRequest.create({ data: data(f) });
    return db.purchaseRequest.update({ where: { id: request.id }, data: {
      quoteRevision: 1, quoteFingerprint: 'b'.repeat(64), buyerConfirmedRevision: 1, confirmedAt: request.createdAt,
      deliveryMethod: 'SELLER_DELIVERY', requiresDeliveryAddress: !meeting, deliveryAddressId: meeting ? null : f.address.id,
      shippingFee: 0, collectionTerms: { collector: 'SELLER', sellerAdvancesShipping: true, buyerPaysConfirmedTotal: true },
    } });
  }
  it('persists database-clock 48h TTL/defaults through generated client without stock/cart/order allocation', async () => {
    const f = await fixture();
    const clock = (await connection.query('SELECT CURRENT_TIMESTAMP AS now')).rows[0].now as Date;
    const request = await db.purchaseRequest.create({ data: data(f) });
    expect(request).toMatchObject({ status: 'PENDING', version: 1, quoteRevision: 0, buyerConfirmedRevision: null, resolvedAt: null, shippingFee: null });
    expect(request.expiresAt.getTime() - request.createdAt.getTime()).toBe(48 * 3600000);
    expect(request.createdAt.getTime()).toBeGreaterThanOrEqual(clock.getTime() - 1);
    expect(await db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).toMatchObject({ stock: 2, status: 'ACTIVE' });
    expect(await db.order.count({ where: { userId: f.buyer.id } })).toBe(0);
    expect(await db.cartItem.count({ where: { userId: f.buyer.id } })).toBe(0);
  });
  it('deduplicates pending buyer+listing while allowing multiple buyers and same-seller listings', async () => {
    const f = await fixture();
    await db.purchaseRequest.create({ data: data(f) });
    await expect(db.purchaseRequest.create({ data: data(f) })).rejects.toMatchObject({ code: 'P2002' });
    await db.purchaseRequest.create({ data: { ...data(f), buyerId: f.buyer2.id } });
    const other = await db.listing.create({ data: { ...f.listing, id: randomUUID(), slug: randomUUID() } });
    await db.purchaseRequest.create({ data: { ...data(f), listingId: other.id } });
    expect(await db.purchaseRequest.count({ where: { sellerId: f.seller.id } })).toBe(3);
  });
  it('keeps buyer+requestKey unique across terminal requests/listings but scopes it to the buyer', async () => {
    const f = await fixture(); const intent = data(f);
    const request = await db.purchaseRequest.create({ data: intent });
    await db.purchaseRequest.update({ where: { id: request.id }, data: { status: 'CANCELLED', resolvedAt: request.createdAt } });
    const other = await db.listing.create({ data: { ...f.listing, id: randomUUID(), slug: randomUUID() } });
    await expect(db.purchaseRequest.create({ data: { ...intent, listingId: other.id } })).rejects.toMatchObject({ code: 'P2002' });
    await db.purchaseRequest.create({ data: { ...intent, buyerId: f.buyer2.id } });
    await db.purchaseRequest.create({ data: data(f) }); // New deliberate intent after terminal.
    expect(await db.purchaseRequest.count({ where: { sellerId: f.seller.id } })).toBe(3);
  });
  it('does not release a stored PENDING slot merely because wall-clock expiry has passed', async () => {
    const f = await fixture(); const createdAt = new Date(Date.now() - 49 * 3600000);
    const request = await db.purchaseRequest.create({ data: { ...data(f), createdAt, expiresAt: new Date(createdAt.getTime() + 48 * 3600000) } });
    await expect(db.purchaseRequest.create({ data: data(f) })).rejects.toMatchObject({ code: 'P2002' });
    await db.purchaseRequest.update({ where: { id: request.id }, data: { status: 'EXPIRED', resolvedAt: new Date() } });
    await db.purchaseRequest.create({ data: data(f) });
    expect((await db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(2);
  });
  it.each([
    ['zero quantity', '"quantity"=0'], ['quantity above limit', '"quantity"=100'],
    ['self request', '"sellerId"="buyerId"'], ['negative price', '"unitPrice"=-1'],
    ['overflow total', '"unitPrice"=2147483647,"quantity"=2'], ['negative fee', '"shippingFee"=-1'],
    ['invalid key', '"requestKey"=\'short\''], ['invalid creation hash', '"creationFingerprint"=\'NOT-SHA256\''],
    ['blank product snapshot', '"productName"=\' \'' ], ['invalid version', '"version"=0'],
    ['negative revision', '"quoteRevision"=-1'], ['wrong TTL', '"expiresAt"="createdAt"+interval \'47 hours\''],
    ['pending resolved', '"resolvedAt"="createdAt"'], ['missing terminal timestamp', '"status"=\'CANCELLED\''],
    ['early expiry', '"status"=\'EXPIRED\',"resolvedAt"="createdAt"'],
    ['confirmation without revision', '"confirmedAt"="createdAt"'],
    ['incomplete quote', '"quoteRevision"=1'], ['unconfirmed acceptance', '"status"=\'ACCEPTED\',"resolvedAt"="createdAt"'],
  ])('CHECK rejects %s and preserves row', async (_label, clause) => {
    const f = await fixture(); const request = await db.purchaseRequest.create({ data: data(f) });
    await rejectedUpdate(request.id, clause, []);
  });
  it('allows stale confirmation metadata for revised quotes but forbids accepting it or a late/invalid confirmation', async () => {
    const f = await fixture(); const request = await confirmed(f);
    await db.purchaseRequest.update({ where: { id: request.id }, data: { quoteRevision: 2, quoteFingerprint: 'c'.repeat(64) } });
    await rejectedUpdate(request.id, '"status"=\'ACCEPTED\',"resolvedAt"="createdAt"', []);
    await rejectedUpdate(request.id, '"buyerConfirmedRevision"=3', []);
    await rejectedUpdate(request.id, '"quoteFingerprint"=\'INVALID\'', []);
    await rejectedUpdate(request.id, '"confirmedAt"="createdAt"-interval \'1 second\'', []);
    await rejectedUpdate(request.id, '"buyerConfirmedRevision"=2,"status"=\'ACCEPTED\',"resolvedAt"="expiresAt"', []);
    await db.purchaseRequest.update({ where: { id: request.id }, data: { buyerConfirmedRevision: 2, status: 'ACCEPTED', resolvedAt: request.createdAt } });
    expect((await db.purchaseRequest.findUniqueOrThrow({ where: { id: request.id } })).status).toBe('ACCEPTED');
  });
  it('validates delivery/address/collector declarations with no arbitrary contact JSON', async () => {
    const f = await fixture(); const request = await confirmed(f);
    await rejectedUpdate(request.id, '"requiresDeliveryAddress"=true', []);
    await rejectedUpdate(request.id, '"deliveryAddressId"=$2', [f.address.id]);
    await rejectedUpdate(request.id, '"collectionTerms"=$2::jsonb', [JSON.stringify({ collector: 'SELLER', sellerAdvancesShipping: true })]);
    for (const bad of [null, [], 'phone', { collector: 'SELLER', sellerAdvancesShipping: true, buyerPaysConfirmedTotal: 'true' },
      { collector: 'SELLER', sellerAdvancesShipping: true, buyerPaysConfirmedTotal: true, phone: '0900000000' }]) {
      await rejectedUpdate(request.id, '"collectionTerms"=$2::jsonb', [JSON.stringify(bad)]);
    }
    await rejectedUpdate(request.id, '"deliveryMethod"=\'MANUAL_CARRIER\'', []);
    await db.purchaseRequest.update({ where: { id: request.id }, data: { buyerConfirmedRevision: null, confirmedAt: null,
      deliveryMethod: 'MANUAL_CARRIER', requiresDeliveryAddress: true,
      collectionTerms: { collector: 'CARRIER', sellerAdvancesShipping: true, buyerPaysConfirmedTotal: true, carrierCodSupportedDeclared: true } } });
    // Seller proposal may await buyer Address choice, but confirmation cannot.
    await rejectedUpdate(request.id, '"buyerConfirmedRevision"=1,"confirmedAt"="createdAt"', []);
    await rejectedUpdate(request.id, '"collectionTerms"=$2::jsonb', [JSON.stringify({ collector: 'CARRIER', sellerAdvancesShipping: true, buyerPaysConfirmedTotal: true, carrierCodSupportedDeclared: false })]);
    await db.purchaseRequest.update({ where: { id: request.id }, data: { deliveryAddressId: f.address.id, buyerConfirmedRevision: 1, confirmedAt: request.createdAt } });
    expect((await db.purchaseRequest.findUniqueOrThrow({ where: { id: request.id } })).deliveryAddressId).toBe(f.address.id);
  });
  it('enforces all core FKs and restricts deletion of referenced history', async () => {
    const f = await fixture(); const request = await confirmed(f, false);
    for (const field of ['buyerId', 'sellerId', 'listingId', 'deliveryAddressId']) {
      await rejectedUpdate(request.id, `"${field}"=$2`, ['missing-fixture-id'], '23503');
    }
    await expect(db.address.delete({ where: { id: f.address.id } })).rejects.toMatchObject({ code: 'P2003' });
    await expect(db.user.delete({ where: { id: f.buyer.id } })).rejects.toMatchObject({ code: 'P2003' });
    await expect(db.listing.delete({ where: { id: f.listing.id } })).rejects.toMatchObject({ code: 'P2003' });
    expect(await db.purchaseRequest.findUniqueOrThrow({ where: { id: request.id } })).toMatchObject({ listingId: f.listing.id, deliveryAddressId: f.address.id });
  });
  it('supports nullable meeting Address and unique Order link without changing global status defaults', async () => {
    const f = await fixture(); const request = await confirmed(f);
    await db.purchaseRequest.update({ where: { id: request.id }, data: { status: 'ACCEPTED', resolvedAt: request.createdAt } });
    const orderData = { userId: f.buyer.id, purchaseRequestId: request.id, addressSnapshot: {}, subtotal: 100000, shipping: 0, total: 100000 };
    const order = await db.order.create({ data: orderData });
    expect(order).toMatchObject({ addressId: null, purchaseRequestId: request.id, status: 'PROCESSING', discountAmount: 0 });
    // The schema does NOT claim exactly-one item or service allocation. Later writer must explicitly PREPARING.
    expect(await db.orderItem.count({ where: { orderId: order.id } })).toBe(0);
    expect(orderView({ ...order, items: [] })).toMatchObject({ addressId: null, address: {}, totals: { total: 100000 } });
    await expect(db.order.create({ data: orderData })).rejects.toMatchObject({ code: 'P2002' });
    await expect(db.purchaseRequest.delete({ where: { id: request.id } })).rejects.toMatchObject({ code: 'P2003' });
    for (const change of ['"couponCode"=\'OLD\'', '"discountAmount"=1']) {
      await connection.query('BEGIN');
      try { await expect(connection.query(`UPDATE "Order" SET ${change} WHERE id=$1`, [order.id])).rejects.toMatchObject({ code: '23514' }); }
      finally { await connection.query('ROLLBACK'); }
    }
    await expect(db.order.create({ data: { ...orderData, purchaseRequestId: 'missing-request' } })).rejects.toMatchObject({ code: 'P2003' });
    expect((await db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(2);
  });
  it('retains required legacy Address, historical discount/snapshots, multi-seller items and PROCESSING defaults', async () => {
    const f = await fixture();
    const base = { userId: f.buyer.id, addressSnapshot: { recipientName: 'Synthetic legacy', address: 'Synthetic legacy street' }, subtotal: 90000, shipping: 10000, total: 100000, discountAmount: 10000, couponCode: 'OLD' };
    await expect(db.order.create({ data: base })).rejects.toMatchObject({ code: 'P2039' });
    const order = await db.order.create({ data: { ...base, addressId: f.address.id, items: { create: [f.seller.id, f.seller2.id].map(sellerId =>
      ({ productId: f.listing.id, sellerId, productName: 'Historical', image: '', quantity: 1, unitPrice: 50000 })) } }, include: { items: true } });
    expect(order.purchaseRequestId).toBeNull();
    expect(order.items.map(item => item.status)).toEqual(['PROCESSING', 'PROCESSING']);
    expect(orderView(order)).toMatchObject({ addressId: f.address.id, address: base.addressSnapshot, discountAmount: 10000, totals: { total: 100000 } });
    expect(orderView(order).fulfillments).toHaveLength(2);
    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).addressSnapshot).toEqual(base.addressSnapshot);
  });
  async function insertSql(client: Client, intent: ReturnType<typeof data>) {
    return client.query(`INSERT INTO "PurchaseRequest" (id,"buyerId","sellerId","listingId",quantity,"requestKey","creationFingerprint","unitPrice","productName","updatedAt")
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,CURRENT_TIMESTAMP) RETURNING id`, [randomUUID(), intent.buyerId, intent.sellerId, intent.listingId, intent.quantity, intent.requestKey, intent.creationFingerprint, intent.unitPrice, intent.productName]);
  }
  it.each(['pending pair', 'idempotency key'])('concurrent SQL inserts enforce %s with one committed row and unchanged inventory', async mode => {
    const f = await fixture(); const intent = data(f);
    const other = await db.listing.create({ data: { ...f.listing, id: randomUUID(), slug: randomUUID() } });
    const clients = [new Client({ connectionString }), new Client({ connectionString })];
    try {
      await Promise.all(clients.map(async client => { await client.connect(); await client.query(`SET search_path TO "${schema}"`); }));
      const results = await Promise.allSettled(clients.map((client, index) => insertSql(client, {
        ...intent, requestKey: index === 1 && mode === 'pending pair' ? randomUUID() : intent.requestKey,
        listingId: index === 1 && mode === 'idempotency key' ? other.id : f.listing.id,
      })));
      expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
      expect(results.find(result => result.status === 'rejected')).toMatchObject({ reason: { code: '23505' } });
      expect(await db.purchaseRequest.count({ where: { buyerId: f.buyer.id } })).toBe(1);
      expect((await db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(2);
      expect(await db.order.count({ where: { userId: f.buyer.id } })).toBe(0);
    } finally { await Promise.all(clients.map(client => client.end())); }
  });
  it('denies restricted-role reads/writes even with temporary grants, and installs no public policies', async () => {
    const f = await fixture(); const request = await db.purchaseRequest.create({ data: data(f) });
    expect((await connection.query('SELECT count(*)::int AS n FROM pg_policies WHERE schemaname=$1', [schema])).rows[0].n).toBe(0);
    for (const role of ['anon', 'authenticated']) {
      await connection.query('BEGIN');
      try {
        await connection.query(`GRANT USAGE ON SCHEMA "${schema}" TO ${role}; GRANT SELECT,INSERT,UPDATE,DELETE ON "PurchaseRequest" TO ${role}; SET LOCAL ROLE ${role}`);
        expect((await connection.query('SELECT count(*)::int AS n FROM "PurchaseRequest"')).rows[0].n).toBe(0);
        expect((await connection.query('UPDATE "PurchaseRequest" SET quantity=2 WHERE id=$1', [request.id])).rowCount).toBe(0);
        expect((await connection.query('DELETE FROM "PurchaseRequest" WHERE id=$1', [request.id])).rowCount).toBe(0);
        await expect(insertSql(connection, data(f))).rejects.toMatchObject({ code: '42501' });
      } finally { await connection.query('ROLLBACK'); }
      expect(await db.purchaseRequest.findUniqueOrThrow({ where: { id: request.id } })).toMatchObject({ quantity: 1 });
    }
  });
  it('concurrent SQL Order links commit at most one row without claiming acceptance/allocation service correctness', async () => {
    const f = await fixture(); const request = await confirmed(f);
    await db.purchaseRequest.update({ where: { id: request.id }, data: { status: 'ACCEPTED', resolvedAt: request.createdAt } });
    const clients = [new Client({ connectionString }), new Client({ connectionString })];
    try {
      await Promise.all(clients.map(async client => { await client.connect(); await client.query(`SET search_path TO "${schema}"`); }));
      const results = await Promise.allSettled(clients.map(client => client.query(`INSERT INTO "Order"
        (id,"userId","purchaseRequestId","addressSnapshot",subtotal,shipping,total)
        VALUES ($1,$2,$3,'{}',100000,0,100000)`, [randomUUID(), f.buyer.id, request.id])));
      expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
      expect(results.find(result => result.status === 'rejected')).toMatchObject({ reason: { code: '23505' } });
      expect(await db.order.count({ where: { purchaseRequestId: request.id } })).toBe(1);
      expect(await db.orderItem.count({ where: { order: { purchaseRequestId: request.id } } })).toBe(0);
      expect((await db.listing.findUniqueOrThrow({ where: { id: f.listing.id } })).stock).toBe(2);
    } finally { await Promise.all(clients.map(client => client.end())); }
  });
  it('catalog contains exact partial predicate, core query indexes, restricted FKs and no private payload columns', async () => {
    const indexes = (await connection.query('SELECT indexname,indexdef FROM pg_indexes WHERE schemaname=$1', [schema])).rows;
    expect(indexes.find(row => row.indexname === 'PurchaseRequest_one_pending_per_buyer_listing')?.indexdef).toMatch(/UNIQUE.*buyerId.*listingId.*WHERE.*PENDING/);
    for (const name of ['PurchaseRequest_buyerId_requestKey_key', 'Order_purchaseRequestId_key', 'PurchaseRequest_status_expiresAt_id_idx', 'PurchaseRequest_sellerId_status_createdAt_id_idx', 'PurchaseRequest_listingId_status_idx', 'PurchaseRequest_buyerId_createdAt_id_idx']) {
      expect(indexes.some(row => row.indexname === name)).toBe(true);
    }
    const constraints = (await connection.query('SELECT conname,pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE connamespace=$1::regnamespace', [schema])).rows;
    for (const name of ['PurchaseRequest_buyerId_fkey', 'PurchaseRequest_sellerId_fkey', 'PurchaseRequest_listingId_fkey', 'PurchaseRequest_deliveryAddressId_fkey', 'Order_purchaseRequestId_fkey', 'Order_addressId_fkey']) {
      expect(constraints.find(row => row.conname === name)?.definition).toMatch(/ON UPDATE CASCADE ON DELETE RESTRICT/);
    }
    const columns = (await connection.query('SELECT column_name FROM information_schema.columns WHERE table_schema=$1 AND table_name=\'PurchaseRequest\'', [schema])).rows.map(row => row.column_name);
    expect(columns).not.toEqual(expect.arrayContaining(['phone']));
    for (const forbidden of ['phone', 'addressSnapshot', 'consentText', 'supportCaseId', 'contactSnapshot']) expect(columns).not.toContain(forbidden);
  });
  it('upgrades populated 14-migration legacy history without backfill, stock or snapshot rewriting', async () => {
    const upgradeSchema = `order_test_${randomUUID().replaceAll('-', '')}`;
    const client = new Client({ connectionString });
    let before: unknown;
    await verifyTestDatabase();
    await client.connect();
    async function snapshot() {
      return (await client.query(`SELECT
        (SELECT jsonb_agg(to_jsonb(o)-'purchaseRequestId' ORDER BY id) FROM "Order" o) AS orders,
        (SELECT jsonb_agg(to_jsonb(i) ORDER BY id) FROM "OrderItem" i) AS items,
        (SELECT jsonb_agg(to_jsonb(l) ORDER BY id) FROM "Listing" l) AS listings,
        (SELECT jsonb_agg(to_jsonb(c) ORDER BY id) FROM "Coupon" c) AS coupons,
        (SELECT jsonb_agg(to_jsonb(r) ORDER BY id) FROM "CouponRedemption" r) AS redemptions`)).rows[0];
    }
    try {
      await migrateFixtureSchema(client, upgradeSchema, async name => {
        if (name !== '202610110001_purchase_request_core') return;
        expect((await client.query(`SELECT to_regclass('"PurchaseRequest"') AS table_name`)).rows[0].table_name).toBeNull();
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
      expect(before).toBeDefined();
      expect(await snapshot()).toEqual(before);
      expect((await client.query('SELECT count(*)::int AS n FROM "PurchaseRequest"')).rows[0].n).toBe(0);
      expect((await client.query('SELECT "purchaseRequestId" FROM "Order"')).rows[0].purchaseRequestId).toBeNull();
      expect((await client.query('SELECT count(*)::int AS n FROM "OrderItem"')).rows[0].n).toBe(2);
    } finally {
      await dropOwnedSchema(client, upgradeSchema);
      await client.end();
    }
  });
});
