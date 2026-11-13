-- CreateEnum
CREATE TYPE "PlanType" AS ENUM ('BASIC', 'PLUS');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('PENDING', 'PAID', 'EXPIRED', 'CANCELLED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN "plan" "PlanType" NOT NULL DEFAULT 'BASIC',
ADD COLUMN "planExpiresAt" TIMESTAMP(3),
ADD COLUMN "planGracePeriodExpiresAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Listing" ADD COLUMN "isPlanLocked" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "SubscriptionPayment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "plan" "PlanType" NOT NULL DEFAULT 'PLUS',
    "amount" INTEGER NOT NULL DEFAULT 49000,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'PENDING',
    "paymentCode" TEXT NOT NULL,
    "sepayTransactionId" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paidAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),

    CONSTRAINT "SubscriptionPayment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionPayment_paymentCode_key" ON "SubscriptionPayment"("paymentCode");

-- CreateIndex
CREATE INDEX "SubscriptionPayment_userId_status_idx" ON "SubscriptionPayment"("userId", "status");

-- CreateIndex
CREATE INDEX "SubscriptionPayment_paymentCode_idx" ON "SubscriptionPayment"("paymentCode");

-- AddForeignKey
ALTER TABLE "SubscriptionPayment" ADD CONSTRAINT "SubscriptionPayment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
