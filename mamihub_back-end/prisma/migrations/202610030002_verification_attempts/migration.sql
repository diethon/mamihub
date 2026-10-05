ALTER TABLE "EmailVerification" ADD COLUMN "attempts" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "EmailVerification" ADD CONSTRAINT "EmailVerification_attempts_check" CHECK ("attempts" BETWEEN 0 AND 5);
