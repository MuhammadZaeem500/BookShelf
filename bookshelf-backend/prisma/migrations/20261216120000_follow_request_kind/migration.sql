-- CreateEnum
CREATE TYPE "FriendshipKind" AS ENUM ('FRIEND', 'FOLLOW');

-- AlterTable: existing rows keep the friend-request meaning they already had
ALTER TABLE "Friendship" ADD COLUMN "kind" "FriendshipKind" NOT NULL DEFAULT 'FRIEND';

-- CreateIndex
CREATE INDEX "Friendship_receiverId_status_kind_idx" ON "Friendship"("receiverId", "status", "kind");
