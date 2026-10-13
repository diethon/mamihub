-- Additive core expansion only; no business writers, contacts, or legacy backfill.
BEGIN;
CREATE TYPE "PurchaseRequestStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED', 'EXPIRED');
CREATE TYPE "PurchaseDeliveryMethod" AS ENUM ('SELLER_DELIVERY', 'MANUAL_CARRIER');

CREATE TABLE "PurchaseRequest" (
  "id" TEXT NOT NULL,
  "buyerId" TEXT NOT NULL,
  "sellerId" TEXT NOT NULL,
  "listingId" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "status" "PurchaseRequestStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT timezone('UTC'::text, CURRENT_TIMESTAMP),
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL DEFAULT (timezone('UTC'::text, CURRENT_TIMESTAMP) + '48 hours'::interval),
  "resolvedAt" TIMESTAMP(3),
  "resolutionReason" VARCHAR(500),
  "version" INTEGER NOT NULL DEFAULT 1,
  "requestKey" VARCHAR(128) NOT NULL,
  "creationFingerprint" VARCHAR(64) NOT NULL,
  "unitPrice" INTEGER NOT NULL,
  "productName" TEXT NOT NULL,
  "image" TEXT NOT NULL DEFAULT '',
  "quoteRevision" INTEGER NOT NULL DEFAULT 0,
  "quoteFingerprint" VARCHAR(64),
  "buyerConfirmedRevision" INTEGER,
  "confirmedAt" TIMESTAMP(3),
  "deliveryMethod" "PurchaseDeliveryMethod",
  "requiresDeliveryAddress" BOOLEAN,
  "shippingFee" INTEGER,
  "collectionTerms" JSONB,
  "deliveryProvinceCode" TEXT,
  "deliveryWardCode" TEXT,
  "deliveryAddressId" TEXT,
  CONSTRAINT "PurchaseRequest_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_quantity_check" CHECK ("quantity" BETWEEN 1 AND 99);
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_participants_check" CHECK ("buyerId" <> "sellerId");
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_time_check" CHECK ((
  "expiresAt" = "createdAt" + interval '48 hours' AND
  (("status" = 'PENDING' AND "resolvedAt" IS NULL) OR
   ("status" <> 'PENDING' AND "resolvedAt" IS NOT NULL AND "resolvedAt" >= "createdAt")) AND
  ("status" <> 'ACCEPTED' OR "resolvedAt" < "expiresAt") AND
  ("status" <> 'EXPIRED' OR "resolvedAt" >= "expiresAt")
) IS TRUE);
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_revision_check" CHECK ((
  "version" >= 1 AND "quoteRevision" >= 0 AND
  (("buyerConfirmedRevision" IS NULL AND "confirmedAt" IS NULL) OR
   ("buyerConfirmedRevision" BETWEEN 1 AND "quoteRevision" AND "confirmedAt" IS NOT NULL AND "confirmedAt" >= "createdAt"))
) IS TRUE);
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_financial_check" CHECK (
  "unitPrice" > 0 AND ("shippingFee" IS NULL OR "shippingFee" >= 0) AND
  "unitPrice"::bigint * "quantity" + COALESCE("shippingFee", 0)::bigint <= 2147483647
);
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_identity_check" CHECK (
  length(btrim("requestKey")) BETWEEN 8 AND 128 AND "creationFingerprint" ~ '^[0-9a-f]{64}$' AND
  ("quoteFingerprint" IS NULL OR "quoteFingerprint" ~ '^[0-9a-f]{64}$') AND length(btrim("productName")) > 0
);
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_quote_check" CHECK ((
  ("quoteRevision" = 0 AND "deliveryMethod" IS NULL AND "requiresDeliveryAddress" IS NULL AND
   "shippingFee" IS NULL AND "collectionTerms" IS NULL AND "quoteFingerprint" IS NULL AND "buyerConfirmedRevision" IS NULL) OR
  ("quoteRevision" >= 1 AND "deliveryMethod" IS NOT NULL AND "requiresDeliveryAddress" IS NOT NULL AND
   "shippingFee" IS NOT NULL AND "collectionTerms" IS NOT NULL AND "quoteFingerprint" IS NOT NULL)
) IS TRUE);
-- Exact structured declarations, not a carrier/payment verification or arbitrary JSON payload.
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_collection_check" CHECK ((
  "collectionTerms" IS NULL OR (
    jsonb_typeof("collectionTerms") = 'object' AND
    "collectionTerms" - ARRAY['collector','sellerAdvancesShipping','buyerPaysConfirmedTotal','carrierCodSupportedDeclared']::text[] = '{}'::jsonb AND
    "collectionTerms"->'sellerAdvancesShipping' = 'true'::jsonb AND
    "collectionTerms"->'buyerPaysConfirmedTotal' = 'true'::jsonb AND
    (("deliveryMethod" = 'SELLER_DELIVERY' AND "collectionTerms"->'collector' = '"SELLER"'::jsonb AND
      (NOT ("collectionTerms" ? 'carrierCodSupportedDeclared') OR "collectionTerms"->'carrierCodSupportedDeclared' = 'false'::jsonb)) OR
     ("deliveryMethod" = 'MANUAL_CARRIER' AND "collectionTerms"->'collector' = '"CARRIER"'::jsonb AND
      "collectionTerms"->'carrierCodSupportedDeclared' = 'true'::jsonb))
  )
) IS TRUE);
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_delivery_check" CHECK ((
  ("deliveryMethod" IS DISTINCT FROM 'MANUAL_CARRIER' OR "requiresDeliveryAddress" IS TRUE) AND
  ("requiresDeliveryAddress" IS DISTINCT FROM false OR "deliveryAddressId" IS NULL) AND
  ("buyerConfirmedRevision" IS NULL OR "requiresDeliveryAddress" IS NOT TRUE OR "deliveryAddressId" IS NOT NULL)
) IS TRUE);
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_accepted_check" CHECK ((
  "status" <> 'ACCEPTED' OR (
    "quoteRevision" >= 1 AND "buyerConfirmedRevision" = "quoteRevision" AND
    "confirmedAt" IS NOT NULL AND "confirmedAt" <= "resolvedAt"
  )
) IS TRUE);

CREATE UNIQUE INDEX "PurchaseRequest_buyerId_requestKey_key" ON "PurchaseRequest"("buyerId", "requestKey");
CREATE UNIQUE INDEX "PurchaseRequest_one_pending_per_buyer_listing" ON "PurchaseRequest"("buyerId", "listingId") WHERE "status" = 'PENDING';
CREATE INDEX "PurchaseRequest_buyerId_createdAt_id_idx" ON "PurchaseRequest"("buyerId", "createdAt", "id");
CREATE INDEX "PurchaseRequest_sellerId_status_createdAt_id_idx" ON "PurchaseRequest"("sellerId", "status", "createdAt", "id");
CREATE INDEX "PurchaseRequest_listingId_status_idx" ON "PurchaseRequest"("listingId", "status");
CREATE INDEX "PurchaseRequest_status_expiresAt_id_idx" ON "PurchaseRequest"("status", "expiresAt", "id");
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PurchaseRequest" ADD CONSTRAINT "PurchaseRequest_deliveryAddressId_fkey" FOREIGN KEY ("deliveryAddressId") REFERENCES "Address"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PurchaseRequest" ENABLE ROW LEVEL SECURITY;

ALTER TABLE "Order" ADD COLUMN "purchaseRequestId" TEXT;
ALTER TABLE "Order" ALTER COLUMN "addressId" DROP NOT NULL;
CREATE UNIQUE INDEX "Order_purchaseRequestId_key" ON "Order"("purchaseRequestId");
ALTER TABLE "Order" ADD CONSTRAINT "Order_purchaseRequestId_fkey" FOREIGN KEY ("purchaseRequestId") REFERENCES "PurchaseRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Order" ADD CONSTRAINT "Order_legacy_address_check" CHECK ("purchaseRequestId" IS NOT NULL OR "addressId" IS NOT NULL);
ALTER TABLE "Order" ADD CONSTRAINT "Order_purchase_request_discount_check" CHECK (
  "purchaseRequestId" IS NULL OR ("couponId" IS NULL AND "couponCode" IS NULL AND "discountAmount" = 0)
);
COMMIT;
