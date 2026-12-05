import { Prisma } from "../../generated/prisma/client";
import { getPrismaClient } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";

type PersistTitleInput = {
  userId: string;
  provider: "IMDB" | "TMDB";
  externalId: string;
  title: string;
  mediaType: "MOVIE" | "SERIES";
  year: number | null;
  runtime: number | null;
  overview: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  releaseDate: Date | null;
};

const mediaSelect = {
  id: true,
  title: true,
  mediaType: true,
  year: true,
  posterUrl: true,
  backdropUrl: true,
  externalIds: { select: { provider: true, externalId: true } },
  ratings: {
    select: { value: true },
    where: {},
    take: 1,
  },
  reviews: {
    select: { id: true },
    where: {},
    take: 1,
  },
} satisfies Prisma.MediaItemSelect;

export const watchHistoryRepository = {
  async ensureMediaItem(input: PersistTitleInput) {
    const db = getPrismaClient();
    const existing = await db.externalMediaId.findUnique({
      where: { provider_externalId: { provider: input.provider, externalId: input.externalId } },
      select: { mediaItem: { select: { id: true } } },
    });
    if (existing) return existing.mediaItem.id;

    try {
      const media = await db.mediaItem.create({
        data: {
          title: input.title,
          mediaType: input.mediaType,
          year: input.year,
          runtime: input.runtime,
          overview: input.overview,
          posterUrl: input.posterUrl,
          backdropUrl: input.backdropUrl,
          releaseDate: input.releaseDate,
          externalIds: { create: { provider: input.provider, externalId: input.externalId } },
        },
        select: { id: true },
      });
      return media.id;
    } catch (error) {
      const raced = await db.externalMediaId.findUnique({
        where: { provider_externalId: { provider: input.provider, externalId: input.externalId } },
        select: { mediaItem: { select: { id: true } } },
      });
      if (raced) return raced.mediaItem.id;
      throw error;
    }
  },

  async markWatched(userId: string, mediaItemId: string) {
    const db = getPrismaClient();
    const [user, mediaItem] = await Promise.all([
      db.user.findUnique({ where: { id: userId }, select: { id: true } }),
      db.mediaItem.findUnique({ where: { id: mediaItemId }, select: { id: true } }),
    ]);
    if (!user) throw new AppError(404, "USER_NOT_FOUND", "User profile not found.");
    if (!mediaItem) throw new AppError(404, "MEDIA_NOT_FOUND", "Media item not found.");

    // Idempotent by design: rating + review + explicit mark-watched must not
    // inflate watchCount or move lastWatchedAt on repeated requests.
    return db.watchHistory.upsert({
      where: { userId_mediaItemId: { userId, mediaItemId } },
      create: { userId, mediaItemId },
      update: {},
      select: {
        id: true,
        watchCount: true,
        firstWatchedAt: true,
        lastWatchedAt: true,
        mediaItem: { select: {
          id: true, title: true, mediaType: true, year: true, posterUrl: true, backdropUrl: true,
          externalIds: { select: { provider: true, externalId: true } },
          ratings: { where: { userId }, select: { value: true }, take: 1 },
          reviews: { where: { userId }, select: { id: true }, take: 1 },
        } },
      },
    });
  },

  async findMany(userId: string, page: number, limit: number, type?: "movie" | "series") {
    const db = getPrismaClient();
    const where: Prisma.WatchHistoryWhereInput = {
      userId,
      ...(type ? { mediaItem: { mediaType: type === "movie" ? "MOVIE" : "SERIES" } } : {}),
    };
    const [items, total] = await Promise.all([
      db.watchHistory.findMany({
        where,
        orderBy: [{ lastWatchedAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          watchCount: true,
          firstWatchedAt: true,
          lastWatchedAt: true,
          mediaItem: {
            select: {
              id: true, title: true, mediaType: true, year: true, posterUrl: true, backdropUrl: true,
              externalIds: { select: { provider: true, externalId: true } },
              ratings: { where: { userId }, select: { value: true }, take: 1 },
              reviews: { where: { userId }, select: { id: true }, take: 1 },
            },
          },
        },
      }),
      db.watchHistory.count({ where }),
    ]);
    return { items, total };
  },

  async remove(userId: string, mediaItemId: string) {
    const result = await getPrismaClient().watchHistory.deleteMany({
      where: { userId, mediaItemId },
    });
    if (result.count === 0) {
      throw new AppError(404, "WATCH_HISTORY_ITEM_NOT_FOUND", "This title is not in your watch history.");
    }
  },
};
