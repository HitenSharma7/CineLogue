
import { getPrismaClient } from "../../lib/prisma";

const prisma = getPrismaClient();

/* =========================================================
   User lookup
========================================================= */

async function findUserById(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      tasteDnaPublic: true,
    },
  });
}

async function findUserByUsername(username: string) {
  return prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      tasteDnaPublic: true,
    },
  });
}

async function updateTasteDnaPrivacy(
  userId: string,
  tasteDnaPublic: boolean,
) {
  return prisma.user.update({
    where: { id: userId },
    data: { tasteDnaPublic },
    select: {
      tasteDnaPublic: true,
    },
  });
}

/* =========================================================
   User activity retrieval
========================================================= */

async function findActivityRecords(userId: string) {
  const [
    watchHistory,
    ratings,
    reviews,
    activeWatchlist,
  ] = await Promise.all([
    prisma.watchHistory.findMany({
      where: { userId },
      select: {
        mediaItemId: true,
        watchCount: true,
      },
    }),

    prisma.rating.findMany({
      where: { userId },
      select: {
        mediaItemId: true,
        value: true,
      },
    }),

    prisma.review.findMany({
      where: { userId },
      select: {
        mediaItemId: true,
      },
    }),

    prisma.watchlist.findMany({
      where: {
        userId,
        removedAt: null,
      },
      select: {
        mediaItemId: true,
      },
    }),
  ]);

  return {
    watchHistory,
    ratings,
    reviews,
    activeWatchlist,
  };
}

/* =========================================================
   Genre retrieval for user activity
========================================================= */

async function findMediaGenres(mediaItemIds: string[]) {
  if (mediaItemIds.length === 0) {
    return [];
  }

  return prisma.mediaItem.findMany({
    where: {
      id: {
        in: mediaItemIds,
      },
    },
    select: {
      id: true,
      year: true,
      genres: {
        select: {
          genre: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
        },
      },
    },
  });
}

/* =========================================================
   Statistics data retrieval
========================================================= */

async function findStatisticsRecords(userId: string) {
  const [
    watchHistory,
    ratingAggregate,
    reviewCount,
    activeWatchlistCount,
  ] = await Promise.all([
    prisma.watchHistory.findMany({
      where: { userId },
      select: {
        watchCount: true,
        mediaItem: {
          select: {
            id: true,
            mediaType: true,
          },
        },
      },
    }),

    prisma.rating.aggregate({
      where: { userId },
      _count: {
        _all: true,
      },
      _avg: {
        value: true,
      },
    }),

    prisma.review.count({
      where: { userId },
    }),

    prisma.watchlist.count({
      where: {
        userId,
        removedAt: null,
      },
    }),
  ]);

  return {
    watchHistory,
    ratingAggregate,
    reviewCount,
    activeWatchlistCount,
  };
}


/* =========================================================
   Repository exports
========================================================= */

export const tasteDnaRepository = {
  findUserById,
  findUserByUsername,
  updateTasteDnaPrivacy,
  findActivityRecords,
  findMediaGenres,
  findStatisticsRecords,
};

/* =========================================================
   Inferred repository types
========================================================= */

export type TasteDnaUserRecord = NonNullable<
  Awaited<ReturnType<typeof findUserById>>
>;

export type TasteDnaActivityRecords = Awaited<
  ReturnType<typeof findActivityRecords>
>;
export type TasteDnaMediaGenres = Awaited<
  ReturnType<typeof findMediaGenres>
>;
export type TasteDnaStatisticsRecords = Awaited<
  ReturnType<typeof findStatisticsRecords>
>;