-- Backfill viewing history from existing ratings and reviews.
-- A title rated and reviewed by the same user must produce only one row.
-- Future review/rating writes update WatchHistory transactionally.
INSERT INTO "WatchHistory" ("id", "userId", "mediaItemId", "watchCount", "firstWatchedAt", "lastWatchedAt")
SELECT gen_random_uuid(), activity."userId", activity."mediaItemId", 1, MIN(activity."watchedAt"), MAX(activity."watchedAt")
FROM (
  SELECT "userId", "mediaItemId", "createdAt" AS "watchedAt"
  FROM "Rating"
  UNION ALL
  SELECT "userId", "mediaItemId", "createdAt" AS "watchedAt"
  FROM "Review"
) AS activity
GROUP BY activity."userId", activity."mediaItemId"
ON CONFLICT ("userId", "mediaItemId") DO NOTHING;
