ALTER TABLE "OrderItem"
  ADD COLUMN "status" "OrderStatus" NOT NULL DEFAULT 'PROCESSING',
  ADD COLUMN "inspection" TEXT,
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Preserve completed/cancelled orders; rejected legacy receipts need return handling.
UPDATE "OrderItem" i SET "status" = CASE WHEN o."inspection" = 'REJECTED' AND o."status" = 'PROCESSING'
  THEN 'RETURN_REQUESTED'::"OrderStatus" ELSE o."status" END,
  "inspection" = o."inspection" FROM "Order" o WHERE i."orderId" = o."id";
UPDATE "Order" SET "status" = 'RETURN_REQUESTED' WHERE "status" = 'PROCESSING' AND "inspection" = 'REJECTED';
UPDATE "Listing" l SET "status" = 'RESERVED' WHERE l."listingType" = 'SALE' AND l."status" = 'SOLD' AND l."stock" = 0
  AND EXISTS (SELECT 1 FROM "OrderItem" i WHERE i."productId" = l."id" AND i."status" IN ('PROCESSING','PREPARING','SHIPPING','RETURN_REQUESTED'));

ALTER TABLE "Listing" ADD CONSTRAINT "Listing_stock_nonnegative" CHECK ("stock" >= 0);
