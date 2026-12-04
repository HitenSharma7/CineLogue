
-- Additive CineLogue schema expansion.
-- Existing tables and the original init migration are intentionally untouched.
-- Review this SQL and take a database backup before applying it.

-- 1. Add Trakt as a supported media provider.
ALTER TYPE "MediaProvider" ADD VALUE IF NOT EXISTS 'TRAKT';


-- 2. Expand MediaItem metadata.
ALTER TABLE "MediaItem"
  ADD COLUMN "year" INTEGER,
  ADD COLUMN "runtime" INTEGER,
  ADD COLUMN "archivedAt" TIMESTAMPTZ(3);

CREATE INDEX "MediaItem_archivedAt_idx"
  ON "MediaItem"("archivedAt");


-- 3. Create Genre table.
CREATE TABLE "Genre" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "Genre_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Genre_slug_key"
  ON "Genre"("slug");


-- 4. Create MediaItemGenre relationship table.
CREATE TABLE "MediaItemGenre" (
  "mediaItemId" UUID NOT NULL,
  "genreId" UUID NOT NULL,
  CONSTRAINT "MediaItemGenre_pkey"
    PRIMARY KEY ("mediaItemId", "genreId")
);

CREATE INDEX "MediaItemGenre_genreId_mediaItemId_idx"
  ON "MediaItemGenre"("genreId", "mediaItemId");

ALTER TABLE "MediaItemGenre"
  ADD CONSTRAINT "MediaItemGenre_mediaItemId_fkey"
  FOREIGN KEY ("mediaItemId")
  REFERENCES "MediaItem"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "MediaItemGenre"
  ADD CONSTRAINT "MediaItemGenre_genreId_fkey"
  FOREIGN KEY ("genreId")
  REFERENCES "Genre"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;


-- 5. Add soft removal to Watchlist.
ALTER TABLE "Watchlist"
  ADD COLUMN "removedAt" TIMESTAMPTZ(3);

DROP INDEX IF EXISTS "Watchlist_userId_addedAt_idx";

CREATE INDEX "Watchlist_userId_removedAt_addedAt_idx"
  ON "Watchlist"("userId", "removedAt", "addedAt");


-- 6. Aggregate WatchHistory while preserving existing watch events.
-- One record per user/title will remain.
-- The earliest ID is retained as the surviving record.
-- All existing records contribute to watchCount.
-- Both earliest and latest watch timestamps are preserved.

CREATE TEMP TABLE "_WatchHistoryAggregate" AS
SELECT
  "userId",
  "mediaItemId",
  (ARRAY_AGG("id" ORDER BY "watchedAt" ASC, "id" ASC))[1]
    AS "survivorId",
  COUNT(*)::INTEGER AS "watchCount",
  MIN("watchedAt") AS "firstWatchedAt",
  MAX("watchedAt") AS "lastWatchedAt"
FROM "WatchHistory"
GROUP BY "userId", "mediaItemId";


ALTER TABLE "WatchHistory"
  ADD COLUMN "watchCount" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "firstWatchedAt"
    TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;


-- Update the surviving record with the correct aggregate values.
UPDATE "WatchHistory" AS wh
SET
  "watchCount" = agg."watchCount",
  "firstWatchedAt" = agg."firstWatchedAt",
  "watchedAt" = agg."lastWatchedAt"
FROM "_WatchHistoryAggregate" AS agg
WHERE wh."id" = agg."survivorId";


-- Delete duplicate records only after aggregation.
DELETE FROM "WatchHistory" AS wh
USING "_WatchHistoryAggregate" AS agg
WHERE wh."userId" = agg."userId"
  AND wh."mediaItemId" = agg."mediaItemId"
  AND wh."id" <> agg."survivorId";


DROP TABLE "_WatchHistoryAggregate";


-- Rename the original timestamp to lastWatchedAt.
ALTER TABLE "WatchHistory"
  RENAME COLUMN "watchedAt" TO "lastWatchedAt";


-- Add uniqueness and query indexes.
DROP INDEX IF EXISTS "WatchHistory_userId_watchedAt_idx";

CREATE UNIQUE INDEX "WatchHistory_userId_mediaItemId_key"
  ON "WatchHistory"("userId", "mediaItemId");

CREATE INDEX "WatchHistory_userId_lastWatchedAt_idx"
  ON "WatchHistory"("userId", "lastWatchedAt");

ALTER TABLE "WatchHistory"
  ADD CONSTRAINT "WatchHistory_watchCount_check"
  CHECK ("watchCount" >= 1);


-- 7. Create ReviewLike table.
CREATE TABLE "ReviewLike" (
  "id" UUID NOT NULL,
  "reviewId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ReviewLike_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ReviewLike_reviewId_userId_key"
  ON "ReviewLike"("reviewId", "userId");

CREATE INDEX "ReviewLike_userId_createdAt_idx"
  ON "ReviewLike"("userId", "createdAt");

ALTER TABLE "ReviewLike"
  ADD CONSTRAINT "ReviewLike_reviewId_fkey"
  FOREIGN KEY ("reviewId")
  REFERENCES "Review"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ReviewLike"
  ADD CONSTRAINT "ReviewLike_userId_fkey"
  FOREIGN KEY ("userId")
  REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;


-- 8. Create CatalogueCheckpoint table.
CREATE TABLE "CatalogueCheckpoint" (
  "key" TEXT NOT NULL,
  "query" TEXT NOT NULL,
  "mediaType" "MediaType" NOT NULL,
  "nextPage" INTEGER,
  "completed" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "CatalogueCheckpoint_pkey" PRIMARY KEY ("key")
);

CREATE INDEX "CatalogueCheckpoint_mediaType_completed_idx"
  ON "CatalogueCheckpoint"("mediaType", "completed");


-- 9. Add metadata sanity checks.
ALTER TABLE "MediaItem"
  ADD CONSTRAINT "MediaItem_year_check"
    CHECK ("year" IS NULL OR "year" BETWEEN 1800 AND 3000),
  ADD CONSTRAINT "MediaItem_runtime_check"
    CHECK ("runtime" IS NULL OR "runtime" > 0);
