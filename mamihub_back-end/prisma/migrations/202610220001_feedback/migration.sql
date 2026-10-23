BEGIN;

-- Some installations already collected feedback before migration tracking.
-- Adopt only an exactly compatible table and preserve all existing submissions.
CREATE TABLE IF NOT EXISTS "Feedback" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "role" TEXT,
    "category" TEXT,
    "rating" INTEGER,
    "feedback" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Feedback_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Feedback_rating_check" CHECK ("rating" IS NULL OR "rating" BETWEEN 1 AND 5)
);

DO $$
BEGIN
    IF (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'Feedback') <> 8
       OR EXISTS (
         SELECT 1 FROM (VALUES
           ('id', 'text', 'NO'), ('email', 'text', 'NO'), ('name', 'text', 'YES'),
           ('role', 'text', 'YES'), ('category', 'text', 'YES'),
           ('rating', 'integer', 'YES'), ('feedback', 'text', 'NO'),
           ('createdAt', 'timestamp without time zone', 'NO')
         ) AS expected(name, kind, nullable)
         LEFT JOIN information_schema.columns c
           ON c.table_schema = 'public' AND c.table_name = 'Feedback' AND c.column_name = expected.name
         WHERE c.column_name IS NULL OR c.data_type <> expected.kind OR c.is_nullable <> expected.nullable
       )
       OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'Feedback' AND column_name = 'createdAt' AND datetime_precision = 3 AND column_default = 'CURRENT_TIMESTAMP')
       OR NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = '"Feedback"'::regclass AND contype = 'p' AND pg_get_constraintdef(oid) = 'PRIMARY KEY (id)')
    THEN
        RAISE EXCEPTION 'Existing Feedback schema is incompatible; migration stopped without changing submissions';
    END IF;

    IF EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'Feedback_createdAt_idx' AND indexdef <> 'CREATE INDEX "Feedback_createdAt_idx" ON public."Feedback" USING btree ("createdAt")') THEN
        RAISE EXCEPTION 'Existing Feedback index is incompatible';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = '"Feedback"'::regclass AND conname = 'Feedback_rating_check') THEN
        ALTER TABLE "Feedback" ADD CONSTRAINT "Feedback_rating_check" CHECK ("rating" IS NULL OR "rating" BETWEEN 1 AND 5);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS "Feedback_createdAt_idx" ON "Feedback"("createdAt");

-- The REST backend owns feedback access; browser database roles get no policies.
ALTER TABLE "Feedback" ENABLE ROW LEVEL SECURITY;

COMMIT;
