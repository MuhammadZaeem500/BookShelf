-- DropForeignKey
ALTER TABLE "FavoriteBook" DROP CONSTRAINT "FavoriteBook_bookId_fkey";

-- DropForeignKey
ALTER TABLE "FavoriteBook" DROP CONSTRAINT "FavoriteBook_userId_fkey";

-- AlterTable
ALTER TABLE "UserBook" ADD COLUMN     "isFavorite" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "UserSettings" ADD COLUMN     "prioritizeUnread" BOOLEAN NOT NULL DEFAULT true;

-- DropTable
DROP TABLE "FavoriteBook";

-- CreateIndex
CREATE INDEX "UserBook_userId_status_idx" ON "UserBook"("userId", "status");

-- CreateIndex
CREATE INDEX "UserBook_userId_isFavorite_idx" ON "UserBook"("userId", "isFavorite");

