-- DropForeignKey (safe if FavoriteBook does not exist)
ALTER TABLE IF EXISTS "FavoriteBook" DROP CONSTRAINT IF EXISTS "FavoriteBook_bookId_fkey";
ALTER TABLE IF EXISTS "FavoriteBook" DROP CONSTRAINT IF EXISTS "FavoriteBook_userId_fkey";

-- AlterTable
ALTER TABLE IF EXISTS "UserBook" ADD COLUMN IF NOT EXISTS "isFavorite" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE IF EXISTS "UserSettings" ADD COLUMN IF NOT EXISTS "prioritizeUnread" BOOLEAN NOT NULL DEFAULT true;

-- DropTable
DROP TABLE IF EXISTS "FavoriteBook";

-- CreateIndex
CREATE INDEX IF NOT EXISTS "UserBook_userId_status_idx" ON "UserBook"("userId", "status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "UserBook_userId_isFavorite_idx" ON "UserBook"("userId", "isFavorite");