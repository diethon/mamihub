-- Additive: existing avatars remain usable; new avatars reference owned uploads.
ALTER TABLE "User" ADD COLUMN "avatarUploadId" TEXT;
ALTER TABLE "User" ADD CONSTRAINT "User_avatarUploadId_fkey"
  FOREIGN KEY ("avatarUploadId") REFERENCES "Upload"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
