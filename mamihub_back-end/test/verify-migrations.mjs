import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { Client } from 'pg';
import { verifyTestDatabase, assertTestEnvironment } from './test-safety.mjs';

await verifyTestDatabase();
const db = new Client({ connectionString: assertTestEnvironment() });
await db.connect();
try {
  const migrations = (await readdir('prisma/migrations', { withFileTypes: true })).filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  const sql = (await Promise.all(migrations.map(name => readFile(`prisma/migrations/${name}/migration.sql`, 'utf8')))).join('\n');
  const appliedRows = (await db.query('SELECT migration_name,checksum FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name')).rows;
  const applied = appliedRows.map(row => row.migration_name);
  assert.deepEqual(applied, migrations, 'Full migration history must be applied');
  for (const row of appliedRows) assert.equal(row.checksum, createHash('sha256').update(await readFile(`prisma/migrations/${row.migration_name}/migration.sql`)).digest('hex'), `Migration checksum mismatch: ${row.migration_name}`);
  const indexNames = [...new Set([...sql.matchAll(/CREATE\s+(?:UNIQUE\s+)?INDEX\s+"([^"]+)"/g)].map(match => match[1]))];
  const constraintNames = [...new Set([...sql.matchAll(/(?:ADD\s+)?CONSTRAINT\s+"([^"]+)"/g)].map(match => match[1]))];
  const rlsTables = [...new Set([...sql.matchAll(/ALTER TABLE\s+"([^"]+)"\s+ENABLE ROW LEVEL SECURITY/g)].map(match => match[1]))];
  const indexes = (await db.query("SELECT indexname,indexdef FROM pg_indexes WHERE schemaname='public'")).rows;
  const constraints = (await db.query("SELECT conname,contype,pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE connamespace='public'::regnamespace")).rows;
  for (const name of indexNames) assert.ok(indexes.some(row => row.indexname === name), `Missing migration index: ${name}`);
  for (const name of constraintNames) assert.ok(constraints.some(row => row.conname === name), `Missing migration constraint: ${name}`);
  for (const table of rlsTables) {
    const { rows } = await db.query("SELECT relrowsecurity FROM pg_class WHERE oid=($1)::regclass", [`public."${table}"`]);
    assert.equal(rows[0].relrowsecurity, true, `Missing RLS: ${table}`);
  }
  assert.equal((await db.query("SELECT count(*)::int AS n FROM pg_policies WHERE schemaname='public'")).rows[0].n, 0, 'Unexpected public policy');
  for (const name of ['Address_one_live_default', 'ExchangeRequest_one_accepted_per_product', 'ExchangeRequest_one_open_per_requester', 'PurchaseRequest_one_pending_per_buyer_listing', 'TransactionConsentEvent_one_withdrawal']) {
    assert.match(indexes.find(row => row.indexname === name)?.indexdef ?? '', /WHERE/, `Missing partial predicate: ${name}`);
  }
  assert.match(constraints.find(row => row.conname === 'ListingImage_uploadId_fkey').definition, /ON DELETE RESTRICT/);
  assert.match(constraints.find(row => row.conname === 'ChatMessage_uploadId_fkey').definition, /ON DELETE RESTRICT/);
  const triggers = (await db.query("SELECT tgname,tgdeferrable,tginitdeferred FROM pg_trigger WHERE tgrelid IN (SELECT oid FROM pg_class WHERE relnamespace='public'::regnamespace) AND NOT tgisinternal")).rows;
  for (const name of ['PrivateContactSelection_guard', 'TransactionConsentEvent_guard', 'TransactionContactBinding_immutable']) assert.ok(triggers.some(row => row.tgname === name), `Missing private guard: ${name}`);
  assert.ok(triggers.some(row => row.tgname === 'TransactionContactBinding_validate' && row.tgdeferrable && row.tginitdeferred), 'Binding validation must be deferred until commit');
  const privateFunctions = (await db.query("SELECT proname,prosecdef FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname LIKE 'private_%'")).rows;
  assert.equal(privateFunctions.length, 4); assert.ok(privateFunctions.every(row => !row.prosecdef), 'Private guards must not elevate privileges');
  console.log(`PASS catalog: ${migrations.length} migrations, ${indexNames.length} named indexes, ${constraintNames.length} constraints, ${rlsTables.length} RLS tables; no public policies.`);
  await db.query('BEGIN');
  try {
    await db.query(`INSERT INTO "User" (id,email,name) VALUES ('verify-user','verify@example.test','Fixture'), ('verify-user2','verify2@example.test','Fixture2');
      INSERT INTO "Category" (id,name,slug) VALUES ('verify-category','Fixture','verify-category');
      INSERT INTO "Listing" (id,slug,name,price,stock,"imageAlt","categoryId","sellerId",condition,"conditionDescription",location,"updatedAt","listingType")
      VALUES ('verify-sale','verify-sale','Fixture',100,2,'Fixture','verify-category','verify-user','GOOD','Fixture','Fixture',now(),'SALE'),
             ('verify-free','verify-free','Fixture',0,1,'Fixture','verify-category','verify-user','GOOD','Fixture','Fixture',now(),'FREE_EXCHANGE');
      INSERT INTO "Address" (id,"userId","recipientName",phone,address,"updatedAt","isDefault") VALUES ('verify-address','verify-user','Fixture','0900000000','Fixture',now(),true);
      INSERT INTO "Order" (id,"userId","addressId","addressSnapshot",subtotal,shipping,total) VALUES ('verify-order','verify-user','verify-address','{}',100,0,100);
      INSERT INTO "Favorite" ("userId","productId") VALUES ('verify-user','verify-sale');
      INSERT INTO "ExchangeRequest" (id,"productId","requesterId",status,"updatedAt") VALUES ('verify-exchange','verify-free','verify-user','ACCEPTED',now());`);
    async function rejected(label, sql, code) {
      await db.query('SAVEPOINT rejection');
      let actual;
      try { await db.query(sql); } catch (error) { actual = error.code; }
      await db.query('ROLLBACK TO SAVEPOINT rejection');
      assert.equal(actual, code, label);
      console.log(`PASS enforced: ${label}`);
    }
    await rejected('negative stock', `UPDATE "Listing" SET stock=-1 WHERE id='verify-sale'`, '23514');
    await rejected('SALE price/type', `UPDATE "Listing" SET price=0 WHERE id='verify-sale'`, '23514');
    await rejected('age bounds', `UPDATE "Listing" SET "ageMin"=10,"ageMax"=2 WHERE id='verify-sale'`, '23514');
    await rejected('cart quantity', `INSERT INTO "CartItem" VALUES ('verify-user','verify-sale',0)`, '23514');
    await rejected('order item quantity/price', `INSERT INTO "OrderItem" (id,"orderId","productId","sellerId","productName",image,quantity,"unitPrice") VALUES ('verify-item','verify-order','verify-sale','verify-user','Fixture','',0,100)`, '23514');
    await rejected('order totals', `UPDATE "Order" SET total=99 WHERE id='verify-order'`, '23514');
    await rejected('report target XOR', `INSERT INTO "Report" (id,"reporterId",reason) VALUES ('verify-report','verify-user','OTHER')`, '23514');
    await rejected('address hours', `UPDATE "Address" SET "quietStart"=24 WHERE id='verify-address'`, '23514');
    await rejected('verification attempts', `INSERT INTO "EmailVerification" (id,"userId","tokenHash","expiresAt",attempts) VALUES ('verify-email','verify-user','verify-hash',now(),6)`, '23514');
    await rejected('single live default address', `INSERT INTO "Address" (id,"userId","recipientName",phone,address,"updatedAt","isDefault") VALUES ('verify-address2','verify-user','Fixture','0900000000','Fixture',now(),true)`, '23505');
    await rejected('single accepted free request', `INSERT INTO "ExchangeRequest" (id,"productId","requesterId",status,"updatedAt") VALUES ('verify-exchange2','verify-free','verify-user2','ACCEPTED',now())`, '23505');
    await rejected('single open free request per requester', `INSERT INTO "ExchangeRequest" (id,"productId","requesterId",status,"updatedAt") VALUES ('verify-exchange3','verify-free','verify-user','PENDING',now())`, '23505');
    await rejected('favorite uniqueness', `INSERT INTO "Favorite" VALUES ('verify-user','verify-sale')`, '23505');
    await rejected('referential integrity', `INSERT INTO "Favorite" VALUES ('verify-user','missing-listing')`, '23503');
    for (const role of ['anon', 'authenticated']) {
      // Grant within a rolled-back transaction so RLS, rather than absent grants, is exercised.
      await db.query(`GRANT USAGE ON SCHEMA public TO ${role}; GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO ${role}; SET LOCAL ROLE ${role}`);
      for (const table of rlsTables) assert.equal((await db.query(`SELECT count(*)::int AS n FROM "${table}"`)).rows[0].n, 0, `${role} read leak: ${table}`);
      await rejected(`${role} RLS write denied`, `INSERT INTO "User" (id,email,name) VALUES ('rls-${role}','rls-${role}@example.test','Fixture')`, '42501');
      await db.query('RESET ROLE');
      console.log(`PASS RLS principal ${role}: all ${rlsTables.length} tables hidden, insert denied.`);
    }
  } finally { await db.query('ROLLBACK'); }
  console.log('PASS fixture verification rolled back; no business records retained. Local role emulation is not a hosted Supabase verification.');
} finally { await db.end(); }
