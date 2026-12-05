CREATE TYPE "FollowPermission" AS ENUM ('ANYONE', 'FRIENDS_ONLY', 'NOBODY');

CREATE TABLE "UserSettings" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "publicProfile" BOOLEAN NOT NULL DEFAULT true,
    "whoCanFollow" "FollowPermission" NOT NULL DEFAULT 'ANYONE',
    "readingActivity" BOOLEAN NOT NULL DEFAULT false,
    "reviewsVisible" BOOLEAN NOT NULL DEFAULT true,
    "theme" TEXT NOT NULL DEFAULT 'system',
    "defaultStatus" "ReadingStatus" NOT NULL DEFAULT 'READING',
    "preferredGenres" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "annualGoal" INTEGER NOT NULL DEFAULT 60,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "UserSettings_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UserSettings_userId_key" ON "UserSettings"("userId");
ALTER TABLE "UserSettings" ADD CONSTRAINT "UserSettings_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
