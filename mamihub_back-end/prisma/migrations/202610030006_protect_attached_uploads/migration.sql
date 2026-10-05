-- Constraint change only: no records or columns are removed. Preserve referenced
-- files even when deletion races with a listing/chat image attachment.
BEGIN;
ALTER TABLE "ChatMessage"
  DROP CONSTRAINT "ChatMessage_uploadId_fkey",
  ADD CONSTRAINT "ChatMessage_uploadId_fkey"
    FOREIGN KEY ("uploadId") REFERENCES "Upload"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ListingImage"
  DROP CONSTRAINT "ListingImage_uploadId_fkey",
  ADD CONSTRAINT "ListingImage_uploadId_fkey"
    FOREIGN KEY ("uploadId") REFERENCES "Upload"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
COMMIT;
