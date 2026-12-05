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
} satisfies Prisma.MediaItemSelect;

export const watchlistRepository = {
  async add(input: PersistTitleInput) {
    const db = getPrismaClient();

    let media = await db.externalMediaId.findUnique({
      where: {
        provider_externalId: {
          provider: input.provider,
          externalId: input.externalId,
        },
      },
      select: { mediaItem: { select: mediaSelect } },
    }).then(record => record?.mediaItem ?? null);

    if (!media) {
      try {
        media = await db.mediaItem.create({
          data: {
            title: input.title,
            mediaType: input.mediaType,
            year: input.year,
            runtime: input.runtime,
            overview: input.overview,
            posterUrl: input.posterUrl,
            backdropUrl: input.backdropUrl,
            releaseDate: input.releaseDate,
            externalIds: {
              create: {
                provider: input.provider,
                externalId: input.externalId,
              },
            },
          },
          select: mediaSelect,
        });
      } catch (error) {
        // Another request may have inserted the same provider ID concurrently.
        const existing = await db.externalMediaId.findUnique({
          where: {
            provider_externalId: {
              provider: input.provider,
              externalId: input.externalId,
            },
          },
          select: { mediaItem: { select: mediaSelect } },
        });

        if (!existing) throw error;
        media = existing.mediaItem;
      }
    }

    const item = await db.watchlist.upsert({
      where: {
        userId_mediaItemId: {
          userId: input.userId,
          mediaItemId: media.id,
        },
      },
      create: {
        userId: input.userId,
        mediaItemId: media.id,
      },
      update: {
        removedAt: null,
        addedAt: new Date(),
      },
      select: {
        id: true,
        addedAt: true,
        mediaItem: { select: mediaSelect },
      },
    });

    return item;
  },

  async findMany(userId: string, page: number, limit: number) {
    const db = getPrismaClient();
    const where = { userId, removedAt: null };

    const [items, total] = await Promise.all([
      db.watchlist.findMany({
        where,
        orderBy: [{ addedAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          addedAt: true,
          mediaItem: { select: mediaSelect },
        },
      }),
      db.watchlist.count({ where }),
    ]);

    return { items, total };
  },

  async remove(userId: string, mediaItemId: string) {
    const result = await getPrismaClient().watchlist.updateMany({
      where: { userId, mediaItemId, removedAt: null },
      data: { removedAt: new Date() },
    });

    if (result.count === 0) {
      throw new AppError(404, "WATCHLIST_ITEM_NOT_FOUND", "This title is not in your active watchlist.");
    }
  },
};
