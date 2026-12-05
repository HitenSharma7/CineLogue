-- Backfill viewing history from existing ratings and reviews.
-- Rating/review creation also writes WatchHistory transactionally going forward.
INSERT INTO "WatchHistory" ("id", "userId", "mediaItemId", "watchCount", "firstWatchedAt", "lastWatchedAt")
SELECT gen_random_uuid(), activity."userId", activity."mediaItemId", 1, activity."watchedAt", activity."watchedAt"
FROM (
  SELECT "userId", "mediaItemId", MIN("createdAt") AS "watchedAt"
  FROM "Rating"
  GROUP BY "userId", "mediaItemId"
  UNION ALL
  SELECT "userId", "mediaItemId", MIN("createdAt") AS "watchedAt"
  FROM "Review"
  GROUP BY "userId", "mediaItemId"
) AS activity
ON CONFLICT ("userId", "mediaItemId") DO NOTHING;
