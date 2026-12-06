-- Unify favorites with UserBook relationships.
ALTER TABLE "UserBook" ADD COLUMN "isFavorite" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX "UserBook_userId_status_idx" ON "UserBook"("userId", "status");
CREATE INDEX "UserBook_userId_isFavorite_idx" ON "UserBook"("userId", "isFavorite");

-- Preserve existing favorites by creating or updating their UserBook row.
INSERT INTO "UserBook" ("id", "userId", "bookId", "status", "pagesRead", "percentage", "isFavorite", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, f."userId", f."bookId", 'WANT_TO_READ', 0, 0, true, f."createdAt", f."createdAt"
FROM "FavoriteBook" f
ON CONFLICT ("userId", "bookId") DO UPDATE SET "isFavorite" = true;

DROP TABLE "FavoriteBook";
