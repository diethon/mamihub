-- Public profile location is coarse province/ward data, separate from addresses.
ALTER TABLE "User" ADD COLUMN "provinceCode" TEXT,
  ADD COLUMN "provinceName" TEXT, ADD COLUMN "wardCode" TEXT, ADD COLUMN "wardName" TEXT;
