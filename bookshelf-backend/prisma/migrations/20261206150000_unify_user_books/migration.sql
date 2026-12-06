-- Unify favorites with UserBook relationships (idempotent).
ALTER TABLE IF EXISTS "UserBook" ADD COLUMN IF NOT EXISTS "isFavorite" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS "UserBook_userId_status_idx" ON "UserBook"("userId", "status");
CREATE INDEX IF NOT EXISTS "UserBook_userId_isFavorite_idx" ON "UserBook"("userId", "isFavorite");

-- Preserve existing favorites if FavoriteBook exists in this database.
DO $$
BEGIN
  IF to_regclass('public."FavoriteBook"') IS NOT NULL THEN
    INSERT INTO "UserBook" ("id", "userId", "bookId", "status", "pagesRead", "percentage", "isFavorite", "createdAt", "updatedAt")
    SELECT gen_random_uuid()::text, f."userId", f."bookId", 'WANT_TO_READ', 0, 0, true, f."createdAt", f."createdAt"
    FROM "FavoriteBook" f
    ON CONFLICT ("userId", "bookId") DO UPDATE SET "isFavorite" = EXCLUDED."isFavorite";
  END IF;
END
$$;

DROP TABLE IF EXISTS "FavoriteBook";