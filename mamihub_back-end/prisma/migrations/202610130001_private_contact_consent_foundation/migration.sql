-- Additive private foundation; no HTTP writers, consent backfill, retention or keys.
BEGIN;
CREATE TYPE "PrivateContactKind" AS ENUM ('BUYER_DELIVERY', 'SELLER_HANDOVER');
CREATE TYPE "TransactionConsentType" AS ENUM ('BUYER_REQUEST', 'SELLER_HANDOVER', 'BUYER_CONFIRMATION', 'WITHDRAWAL');
CREATE TABLE "PrivateContactSelection" (
  "id" TEXT NOT NULL, "ownerId" TEXT NOT NULL, "kind" "PrivateContactKind" NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1, "ciphertext" BYTEA NOT NULL, "keyId" VARCHAR(64) NOT NULL,
  "nonce" BYTEA NOT NULL, "authTag" BYTEA NOT NULL, "formatVersion" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC'::text, CURRENT_TIMESTAMP),
  "boundRequestId" TEXT, "boundAt" TIMESTAMP(3),
  CONSTRAINT "PrivateContactSelection_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PrivateContactSelection_envelope_check" CHECK (
    "version">=1 AND "formatVersion"=1 AND "keyId" ~ '^[A-Za-z0-9._-]{1,64}$'
    AND octet_length("nonce")=12 AND octet_length("authTag")=16 AND octet_length("ciphertext") BETWEEN 1 AND 8192),
  CONSTRAINT "PrivateContactSelection_binding_check" CHECK (
    ("boundRequestId" IS NULL AND "boundAt" IS NULL) OR
    ("boundRequestId" IS NOT NULL AND "boundAt" IS NOT NULL AND "boundAt">="createdAt"))
);
CREATE UNIQUE INDEX "PrivateContactSelection_boundRequestId_kind_version_key" ON "PrivateContactSelection"("boundRequestId","kind","version");
CREATE UNIQUE INDEX "PrivateContactSelection_keyId_nonce_key" ON "PrivateContactSelection"("keyId","nonce");
CREATE INDEX "PrivateContactSelection_ownerId_createdAt_id_idx" ON "PrivateContactSelection"("ownerId","createdAt","id");
CREATE TABLE "TransactionConsentEvent" (
  "id" TEXT NOT NULL, "actorId" TEXT NOT NULL, "purchaseRequestId" TEXT NOT NULL,
  "type" "TransactionConsentType" NOT NULL, "selectionId" TEXT NOT NULL,
  "policyVersion" VARCHAR(64), "contentDigest" VARCHAR(64), "recipientKind" VARCHAR(16),
  "quoteRevision" INTEGER NOT NULL, "termsFingerprint" VARCHAR(64),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC'::text, CURRENT_TIMESTAMP), "predecessorId" TEXT,
  CONSTRAINT "TransactionConsentEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TransactionConsentEvent_shape_check" CHECK ((
    "quoteRevision">=0 AND ("termsFingerprint" IS NULL OR "termsFingerprint" ~ '^[a-f0-9]{64}$') AND
    (("type"='WITHDRAWAL' AND "policyVersion" IS NULL AND "contentDigest" IS NULL AND "recipientKind" IS NULL AND "predecessorId" IS NOT NULL) OR
     ("type"<>'WITHDRAWAL' AND "policyVersion"='mamihub-transaction-contact-v1' AND "contentDigest" ~ '^[a-f0-9]{64}$'
       AND (("type" IN ('BUYER_REQUEST','BUYER_CONFIRMATION') AND "recipientKind"='SELF') OR ("type"='SELLER_HANDOVER' AND "recipientKind" IS NULL)))) AND
    ("type"<>'BUYER_CONFIRMATION' OR ("quoteRevision">=1 AND "termsFingerprint" IS NOT NULL AND "predecessorId" IS NOT NULL)) AND
    ("type" NOT IN ('BUYER_REQUEST','SELLER_HANDOVER') OR "predecessorId" IS NULL)
  ) IS TRUE)
);
CREATE INDEX "ConsentEvent_request_actor_clock_idx" ON "TransactionConsentEvent"("purchaseRequestId","actorId","createdAt","id");
CREATE INDEX "TransactionConsentEvent_selectionId_idx" ON "TransactionConsentEvent"("selectionId");
CREATE INDEX "TransactionConsentEvent_predecessorId_idx" ON "TransactionConsentEvent"("predecessorId");
CREATE UNIQUE INDEX "TransactionConsentEvent_one_withdrawal" ON "TransactionConsentEvent"("predecessorId") WHERE "type"='WITHDRAWAL';
CREATE TABLE "TransactionContactBinding" (
  "id" TEXT NOT NULL, "purchaseRequestId" TEXT NOT NULL, "orderId" TEXT NOT NULL,
  "buyerSelectionId" TEXT NOT NULL, "sellerSelectionId" TEXT NOT NULL,
  "buyerConsentId" TEXT NOT NULL, "sellerConsentId" TEXT NOT NULL, "confirmationId" TEXT NOT NULL,
  "quoteRevision" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC'::text, CURRENT_TIMESTAMP),
  "completedAt" TIMESTAMP(3), "cancelledAt" TIMESTAMP(3), "accessRevokedAt" TIMESTAMP(3), "retentionAnchorAt" TIMESTAMP(3),
  CONSTRAINT "TransactionContactBinding_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TransactionContactBinding_shape_check" CHECK (
    "quoteRevision">=1 AND "buyerSelectionId"<>"sellerSelectionId" AND "buyerConsentId"<>"sellerConsentId"
    AND "confirmationId" NOT IN ("buyerConsentId","sellerConsentId")
    AND NOT ("completedAt" IS NOT NULL AND "cancelledAt" IS NOT NULL)
    AND ("completedAt" IS NULL OR "completedAt">="createdAt") AND ("cancelledAt" IS NULL OR "cancelledAt">="createdAt")
    AND ("accessRevokedAt" IS NULL OR "accessRevokedAt">="createdAt")
    AND ("retentionAnchorAt" IS NULL OR (COALESCE("completedAt","cancelledAt") IS NOT NULL AND "retentionAnchorAt"=COALESCE("completedAt","cancelledAt"))))
);
CREATE UNIQUE INDEX "TransactionContactBinding_purchaseRequestId_key" ON "TransactionContactBinding"("purchaseRequestId");
CREATE UNIQUE INDEX "TransactionContactBinding_orderId_key" ON "TransactionContactBinding"("orderId");
ALTER TABLE "PrivateContactSelection" ADD CONSTRAINT "PrivateContactSelection_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PrivateContactSelection" ADD CONSTRAINT "PrivateContactSelection_boundRequestId_fkey" FOREIGN KEY ("boundRequestId") REFERENCES "PurchaseRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransactionConsentEvent" ADD CONSTRAINT "TransactionConsentEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransactionConsentEvent" ADD CONSTRAINT "TransactionConsentEvent_purchaseRequestId_fkey" FOREIGN KEY ("purchaseRequestId") REFERENCES "PurchaseRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransactionConsentEvent" ADD CONSTRAINT "TransactionConsentEvent_selectionId_fkey" FOREIGN KEY ("selectionId") REFERENCES "PrivateContactSelection"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransactionConsentEvent" ADD CONSTRAINT "TransactionConsentEvent_predecessorId_fkey" FOREIGN KEY ("predecessorId") REFERENCES "TransactionConsentEvent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransactionContactBinding" ADD CONSTRAINT "TransactionContactBinding_purchaseRequestId_fkey" FOREIGN KEY ("purchaseRequestId") REFERENCES "PurchaseRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransactionContactBinding" ADD CONSTRAINT "TransactionContactBinding_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransactionContactBinding" ADD CONSTRAINT "TransactionContactBinding_buyerSelectionId_fkey" FOREIGN KEY ("buyerSelectionId") REFERENCES "PrivateContactSelection"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransactionContactBinding" ADD CONSTRAINT "TransactionContactBinding_sellerSelectionId_fkey" FOREIGN KEY ("sellerSelectionId") REFERENCES "PrivateContactSelection"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransactionContactBinding" ADD CONSTRAINT "TransactionContactBinding_buyerConsentId_fkey" FOREIGN KEY ("buyerConsentId") REFERENCES "TransactionConsentEvent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransactionContactBinding" ADD CONSTRAINT "TransactionContactBinding_sellerConsentId_fkey" FOREIGN KEY ("sellerConsentId") REFERENCES "TransactionConsentEvent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransactionContactBinding" ADD CONSTRAINT "TransactionContactBinding_confirmationId_fkey" FOREIGN KEY ("confirmationId") REFERENCES "TransactionConsentEvent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PrivateContactSelection" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TransactionConsentEvent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TransactionContactBinding" ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION private_selection_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE request_row record;
BEGIN
  IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Private selection is immutable' USING ERRCODE='23514'; END IF;
  IF TG_OP='INSERT' THEN NEW."createdAt":=timezone('UTC',clock_timestamp());
  ELSE
    IF ROW(NEW.id,NEW."ownerId",NEW.kind,NEW.version,NEW.ciphertext,NEW."keyId",NEW.nonce,NEW."authTag",NEW."formatVersion",NEW."createdAt") IS DISTINCT FROM
       ROW(OLD.id,OLD."ownerId",OLD.kind,OLD.version,OLD.ciphertext,OLD."keyId",OLD.nonce,OLD."authTag",OLD."formatVersion",OLD."createdAt") THEN
      RAISE EXCEPTION 'Private selection is immutable' USING ERRCODE='23514'; END IF;
    IF OLD."boundRequestId" IS NOT NULL AND ROW(NEW."boundRequestId",NEW."boundAt") IS DISTINCT FROM ROW(OLD."boundRequestId",OLD."boundAt") THEN
      RAISE EXCEPTION 'Private selection already bound' USING ERRCODE='23514'; END IF;
  END IF;
  IF NEW."boundRequestId" IS NOT NULL THEN
    EXECUTE format('SELECT * FROM %I."PurchaseRequest" WHERE id=$1',TG_TABLE_SCHEMA) INTO request_row USING NEW."boundRequestId";
    IF request_row.id IS NULL OR NEW."ownerId" IS DISTINCT FROM (CASE WHEN NEW.kind='BUYER_DELIVERY' THEN request_row."buyerId" ELSE request_row."sellerId" END) THEN
      RAISE EXCEPTION 'Private selection binding mismatch' USING ERRCODE='23514'; END IF;
    IF TG_OP='INSERT' OR OLD."boundRequestId" IS NULL THEN
      IF request_row.status<>'PENDING' OR timezone('UTC',clock_timestamp())>=request_row."expiresAt" THEN RAISE EXCEPTION 'Request not pending' USING ERRCODE='23514'; END IF;
      NEW."boundAt":=timezone('UTC',clock_timestamp());
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "PrivateContactSelection_guard" BEFORE INSERT OR UPDATE OR DELETE ON "PrivateContactSelection" FOR EACH ROW EXECUTE FUNCTION private_selection_guard();

CREATE FUNCTION private_consent_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE selection_row record; request_row record; predecessor_row record; expected_digest text; withdrawn boolean;
BEGIN
  IF TG_OP<>'INSERT' THEN RAISE EXCEPTION 'Consent events are append only' USING ERRCODE='23514'; END IF;
  NEW."createdAt":=timezone('UTC',clock_timestamp());
  EXECUTE format('SELECT * FROM %I."PrivateContactSelection" WHERE id=$1',TG_TABLE_SCHEMA) INTO selection_row USING NEW."selectionId";
  EXECUTE format('SELECT * FROM %I."PurchaseRequest" WHERE id=$1',TG_TABLE_SCHEMA) INTO request_row USING NEW."purchaseRequestId";
  IF selection_row.id IS NULL OR request_row.id IS NULL OR selection_row."ownerId"<>NEW."actorId" OR selection_row."boundRequestId" IS DISTINCT FROM NEW."purchaseRequestId"
    OR request_row.status<>'PENDING' OR NEW."createdAt">=request_row."expiresAt" THEN RAISE EXCEPTION 'Consent relation mismatch' USING ERRCODE='23514'; END IF;
  IF NEW.type='SELLER_HANDOVER' THEN
    IF selection_row.kind<>'SELLER_HANDOVER' OR NEW."actorId"<>request_row."sellerId" THEN RAISE EXCEPTION 'Consent capability mismatch' USING ERRCODE='23514'; END IF;
  ELSIF NEW.type IN ('BUYER_REQUEST','BUYER_CONFIRMATION') THEN
    IF selection_row.kind<>'BUYER_DELIVERY' OR NEW."actorId"<>request_row."buyerId" THEN RAISE EXCEPTION 'Consent capability mismatch' USING ERRCODE='23514'; END IF;
  END IF;
  IF NEW.type<>'WITHDRAWAL' THEN
    IF NEW."quoteRevision"<>request_row."quoteRevision" OR NEW."termsFingerprint" IS DISTINCT FROM request_row."quoteFingerprint" THEN RAISE EXCEPTION 'Consent quote mismatch' USING ERRCODE='23514'; END IF;
    expected_digest:=CASE NEW.type WHEN 'BUYER_REQUEST' THEN 'eaa88626e2349116fb16c3f4e23afb612ade99ab283ebd34ccc7ce53c36f90ac' WHEN 'SELLER_HANDOVER' THEN '3343bdbaa788a1c0926c5a4ac0acea76e2a67990a5ade06929f01cf61a05b443' WHEN 'BUYER_CONFIRMATION' THEN 'da8e6047a9352add495d7233d4e41fd09f07970644c59257323c44080917eb7c' END;
    IF NEW."contentDigest" IS DISTINCT FROM expected_digest THEN RAISE EXCEPTION 'Unknown consent content' USING ERRCODE='23514'; END IF;
  END IF;
  IF NEW."predecessorId" IS NOT NULL THEN
    EXECUTE format('SELECT * FROM %I."TransactionConsentEvent" WHERE id=$1',TG_TABLE_SCHEMA) INTO predecessor_row USING NEW."predecessorId";
    IF predecessor_row.id IS NULL OR predecessor_row."actorId"<>NEW."actorId" OR predecessor_row."purchaseRequestId"<>NEW."purchaseRequestId" OR predecessor_row."selectionId"<>NEW."selectionId"
      OR (NEW.type='BUYER_CONFIRMATION' AND predecessor_row.type<>'BUYER_REQUEST') OR (NEW.type='WITHDRAWAL' AND predecessor_row.type='WITHDRAWAL') THEN
      RAISE EXCEPTION 'Consent provenance mismatch' USING ERRCODE='23514'; END IF;
    EXECUTE format('SELECT EXISTS(SELECT 1 FROM %I."TransactionConsentEvent" WHERE type=''WITHDRAWAL'' AND "predecessorId"=$1)',TG_TABLE_SCHEMA) INTO withdrawn USING NEW."predecessorId";
    IF withdrawn THEN RAISE EXCEPTION 'Consent withdrawn' USING ERRCODE='23514'; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "TransactionConsentEvent_guard" BEFORE INSERT OR UPDATE OR DELETE ON "TransactionConsentEvent" FOR EACH ROW EXECUTE FUNCTION private_consent_guard();

CREATE FUNCTION private_binding_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Contact binding is immutable' USING ERRCODE='23514'; END IF;
  IF TG_OP='INSERT' THEN
    NEW."createdAt":=timezone('UTC',clock_timestamp());
    IF NEW."completedAt" IS NOT NULL OR NEW."cancelledAt" IS NOT NULL OR NEW."accessRevokedAt" IS NOT NULL OR NEW."retentionAnchorAt" IS NOT NULL THEN RAISE EXCEPTION 'Initial clocks must be absent' USING ERRCODE='23514'; END IF;
  ELSE
    IF ROW(NEW.id,NEW."purchaseRequestId",NEW."orderId",NEW."buyerSelectionId",NEW."sellerSelectionId",NEW."buyerConsentId",NEW."sellerConsentId",NEW."confirmationId",NEW."quoteRevision",NEW."createdAt") IS DISTINCT FROM
       ROW(OLD.id,OLD."purchaseRequestId",OLD."orderId",OLD."buyerSelectionId",OLD."sellerSelectionId",OLD."buyerConsentId",OLD."sellerConsentId",OLD."confirmationId",OLD."quoteRevision",OLD."createdAt") THEN RAISE EXCEPTION 'Contact binding is immutable' USING ERRCODE='23514'; END IF;
    IF (OLD."completedAt" IS NOT NULL AND NEW."completedAt" IS DISTINCT FROM OLD."completedAt") OR (OLD."cancelledAt" IS NOT NULL AND NEW."cancelledAt" IS DISTINCT FROM OLD."cancelledAt")
      OR (OLD."accessRevokedAt" IS NOT NULL AND NEW."accessRevokedAt" IS DISTINCT FROM OLD."accessRevokedAt") OR (OLD."retentionAnchorAt" IS NOT NULL AND NEW."retentionAnchorAt" IS DISTINCT FROM OLD."retentionAnchorAt") THEN RAISE EXCEPTION 'Clock cannot be rewritten' USING ERRCODE='23514'; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER "TransactionContactBinding_immutable" BEFORE INSERT OR UPDATE OR DELETE ON "TransactionContactBinding" FOR EACH ROW EXECUTE FUNCTION private_binding_immutable();

CREATE FUNCTION private_binding_validate() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE b record; r record; o record; bc record; sc record; cf record; withdrawn boolean;
BEGIN
  EXECUTE format('SELECT * FROM %I."TransactionContactBinding" WHERE id=$1',TG_TABLE_SCHEMA) INTO b USING NEW.id;
  EXECUTE format('SELECT * FROM %I."PurchaseRequest" WHERE id=$1',TG_TABLE_SCHEMA) INTO r USING b."purchaseRequestId";
  EXECUTE format('SELECT * FROM %I."Order" WHERE id=$1',TG_TABLE_SCHEMA) INTO o USING b."orderId";
  EXECUTE format('SELECT * FROM %I."TransactionConsentEvent" WHERE id=$1',TG_TABLE_SCHEMA) INTO bc USING b."buyerConsentId";
  EXECUTE format('SELECT * FROM %I."TransactionConsentEvent" WHERE id=$1',TG_TABLE_SCHEMA) INTO sc USING b."sellerConsentId";
  EXECUTE format('SELECT * FROM %I."TransactionConsentEvent" WHERE id=$1',TG_TABLE_SCHEMA) INTO cf USING b."confirmationId";
  IF r.status IS DISTINCT FROM 'ACCEPTED' OR o."purchaseRequestId" IS DISTINCT FROM r.id OR o."userId" IS DISTINCT FROM r."buyerId" OR b."quoteRevision"<>r."quoteRevision" OR r."buyerConfirmedRevision" IS DISTINCT FROM b."quoteRevision"
    OR bc.type IS DISTINCT FROM 'BUYER_REQUEST' OR sc.type IS DISTINCT FROM 'SELLER_HANDOVER' OR cf.type IS DISTINCT FROM 'BUYER_CONFIRMATION'
    OR bc."actorId" IS DISTINCT FROM r."buyerId" OR sc."actorId" IS DISTINCT FROM r."sellerId" OR cf."actorId" IS DISTINCT FROM r."buyerId"
    OR bc."purchaseRequestId" IS DISTINCT FROM r.id OR sc."purchaseRequestId" IS DISTINCT FROM r.id OR cf."purchaseRequestId" IS DISTINCT FROM r.id
    OR bc."selectionId" IS DISTINCT FROM b."buyerSelectionId" OR sc."selectionId" IS DISTINCT FROM b."sellerSelectionId" OR cf."selectionId" IS DISTINCT FROM b."buyerSelectionId"
    OR sc."quoteRevision"<>b."quoteRevision" OR sc."termsFingerprint" IS DISTINCT FROM r."quoteFingerprint"
    OR cf."predecessorId" IS DISTINCT FROM bc.id OR cf."quoteRevision"<>b."quoteRevision" OR cf."termsFingerprint" IS DISTINCT FROM r."quoteFingerprint" OR cf."createdAt" IS DISTINCT FROM r."confirmedAt"
    THEN RAISE EXCEPTION 'Committed contact binding mismatch' USING ERRCODE='23514'; END IF;
  EXECUTE format('SELECT EXISTS(SELECT 1 FROM %I."TransactionConsentEvent" WHERE type=''WITHDRAWAL'' AND "predecessorId" IN ($1,$2,$3))',TG_TABLE_SCHEMA) INTO withdrawn USING bc.id,sc.id,cf.id;
  IF withdrawn THEN RAISE EXCEPTION 'Consent withdrawn' USING ERRCODE='23514'; END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER "TransactionContactBinding_validate" AFTER INSERT ON "TransactionContactBinding" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION private_binding_validate();
-- This proves relational shape, not authorization, exactly-one item or inventory allocation.
COMMIT;
