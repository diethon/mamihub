CREATE TYPE "UsageDuration" AS ENUM ('UNUSED', 'UNDER_3_MONTHS', 'THREE_TO_SIX_MONTHS', 'SIX_TO_TWELVE_MONTHS', 'ONE_TO_TWO_YEARS', 'OVER_TWO_YEARS');
CREATE TYPE "ListingAccessory" AS ENUM ('COMPLETE_SET', 'BOX', 'MANUAL', 'RECEIPT', 'EXTRA_ACCESSORIES', 'OTHER');
CREATE TYPE "WarrantyStatus" AS ENUM ('NONE', 'ACTIVE');
ALTER TABLE "Listing"
  ADD COLUMN "brand" TEXT,
  ADD COLUMN "model" TEXT,
  ADD COLUMN "usageDuration" "UsageDuration",
  ADD COLUMN "hasDefects" BOOLEAN,
  ADD COLUMN "defectDescription" TEXT,
  ADD COLUMN "accessories" "ListingAccessory"[] NOT NULL DEFAULT ARRAY[]::"ListingAccessory"[],
  ADD COLUMN "accessoriesOther" TEXT,
  ADD COLUMN "warrantyStatus" "WarrantyStatus",
  ADD COLUMN "warrantyExpiresAt" DATE,
  ADD COLUMN "negotiable" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "clothingSize" TEXT,
  ADD COLUMN "material" TEXT,
  ADD COLUMN "expiresAt" DATE,
  ADD COLUMN "isSealed" BOOLEAN,
  ADD COLUMN "quantityLabel" TEXT;
