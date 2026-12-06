import { Prisma } from "../../generated/prisma/client";
import { getPrismaClient } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import { notificationsRepository } from "../notifications/notifications.repository";

import type { ReviewMapperInput } from "./reviews.mapper";
import type {
  ReviewLikeResponse,
  ReviewSort,
} from "./reviews.types";

export interface CreateReviewRecord {
  userId: string;
  mediaItemId: string;
  text: string;
  rating: number;
}

export interface FindMediaReviewsQuery {
  mediaItemId: string;
  currentUserId: string | null;
  page: number;
  limit: number;
  sort: ReviewSort;
}

export interface FindReviewQuery {
  reviewId: string;
  currentUserId: string | null;
}

export interface UpdateOwnedReview {
  reviewId: string;
  userId: string;
  text: string;
  rating: number;
}

export interface DeleteOwnedReview {
  reviewId: string;
  userId: string;
}

export interface FindUserReviewsQuery {
  userId: string;
  page: number;
  limit: number;
  sort: ReviewSort;
}

export interface ReviewLikeQuery {
  reviewId: string;
  userId: string;
}

export interface PaginatedReviewRecords {
  items: ReviewMapperInput[];
  total: number;
}

export interface ReviewsRepository {
  create(input: CreateReviewRecord): Promise<ReviewMapperInput>;
  findManyByMedia(
    input: FindMediaReviewsQuery,
  ): Promise<PaginatedReviewRecords>;
  findById(input: FindReviewQuery): Promise<ReviewMapperInput | null>;
  updateOwned(input: UpdateOwnedReview): Promise<ReviewMapperInput | null>;
  deleteOwned(input: DeleteOwnedReview): Promise<boolean>;
  findManyByUser(
    input: FindUserReviewsQuery,
  ): Promise<PaginatedReviewRecords>;
  like(input: ReviewLikeQuery): Promise<ReviewLikeResponse>;
  unlike(input: ReviewLikeQuery): Promise<ReviewLikeResponse>;
}

const reviewInclude = {
  user: {
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarUrl: true,
    },
  },
  _count: {
    select: {
      likes: true,
    },
  },
} satisfies Prisma.ReviewInclude;

function reviewIncludeForUser(userId: string) {
  return {
    ...reviewInclude,
    likes: {
      where: { userId },
      select: { id: true },
    },
  } satisfies Prisma.ReviewInclude;
}

type ReviewRecord = Prisma.ReviewGetPayload<{
  include: typeof reviewInclude;
}> & {
  likes?: { id: string }[];
};

function toMapperInput(review: ReviewRecord, rating: number | null = null, isMine = false): ReviewMapperInput {
  return {
    id: review.id,
    userId: review.userId,
    mediaItemId: review.mediaItemId,

    // The database column is Review.content; the public API calls it text.
    text: review.content,
    rating,

    createdAt: review.createdAt,
    updatedAt: review.updatedAt,

    author: {
      id: review.user.id,
      username: review.user.username,
      displayName: review.user.displayName,
      avatarUrl: review.user.avatarUrl,
    },
    isMine,

    likeCount: review._count.likes,
    likedByMe: (review.likes?.length ?? 0) > 0,
  };
}

async function attachRatings(items: ReviewRecord[], currentUserId: string | null = null): Promise<ReviewMapperInput[]> {
  if (items.length === 0) return [];
  const mediaItemIds = [...new Set(items.map((item) => item.mediaItemId))];
  const userIds = [...new Set(items.map((item) => item.userId))];
  const ratings = await getPrismaClient().rating.findMany({
    where: {
      mediaItemId: { in: mediaItemIds },
      userId: { in: userIds },
    },
    select: { mediaItemId: true, userId: true, value: true },
  });
  const ratingByPair = new Map(
    ratings.map((rating) => [
      `${rating.mediaItemId}:${rating.userId}`,
      Number(rating.value),
    ]),
  );
  return items.map((item) =>
    toMapperInput(item, ratingByPair.get(`${item.mediaItemId}:${item.userId}`) ?? null, currentUserId === item.userId),
  );
}

function getOrderBy(
  sort: ReviewSort,
): Prisma.ReviewOrderByWithRelationInput[] {
  switch (sort) {
    case "oldest":
      return [
        { createdAt: "asc" },
        { id: "asc" },
      ];

    case "mostLiked":
      return [
        { likes: { _count: "desc" } },
        { createdAt: "desc" },
        { id: "desc" },
      ];

    case "latest":
    default:
      return [
        { createdAt: "desc" },
        { id: "desc" },
      ];
  }
}

function prismaErrorCode(error: unknown): string | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }

  return undefined;
}

async function getLikeCount(reviewId: string): Promise<number> {
  return getPrismaClient().reviewLike.count({
    where: { reviewId },
  });
}

export const reviewsRepository: ReviewsRepository = {
  async create(input) {
    const db = getPrismaClient();

    const [user, mediaItem] = await Promise.all([
      db.user.findUnique({ where: { id: input.userId }, select: { id: true } }),
      db.mediaItem.findUnique({ where: { id: input.mediaItemId }, select: { id: true } }),
    ]);

    if (!user) throw new AppError(404, "USER_NOT_FOUND", "User profile not found.");
    if (!mediaItem) throw new AppError(404, "MEDIA_NOT_FOUND", "Media item not found.");

    try {
      const review = await db.$transaction(async (tx) => {
        const created = await tx.review.create({
          data: {
            userId: input.userId,
            mediaItemId: input.mediaItemId,
            content: input.text,
          },
          include: reviewInclude,
        });

        await tx.rating.upsert({
          where: {
            userId_mediaItemId: {
              userId: input.userId,
              mediaItemId: input.mediaItemId,
            },
          },
          create: {
            userId: input.userId,
            mediaItemId: input.mediaItemId,
            value: input.rating,
          },
          update: { value: input.rating },
        });

        // Review and rating imply the title was watched. Keep this in the
        // same transaction so a failed write cannot create partial activity.
        await tx.watchHistory.upsert({
          where: {
            userId_mediaItemId: {
              userId: input.userId,
              mediaItemId: input.mediaItemId,
            },
          },
          create: {
            userId: input.userId,
            mediaItemId: input.mediaItemId,
          },
          update: {},
        });

        return created;
      });

      return toMapperInput(review, input.rating, true);
    } catch (error) {
      if (prismaErrorCode(error) === "P2002") {
        throw new AppError(409, "REVIEW_ALREADY_EXISTS", "You have already reviewed this title.");
      }
      throw error;
    }
  },

  async findManyByMedia(input) {
    const db = getPrismaClient();
    const where: Prisma.ReviewWhereInput = {
      mediaItemId: input.mediaItemId,
    };

    const include = input.currentUserId
      ? reviewIncludeForUser(input.currentUserId)
      : reviewInclude;

    const [items, total] = await Promise.all([
      db.review.findMany({
        where,
        skip: (input.page - 1) * input.limit,
        take: input.limit,
        orderBy: getOrderBy(input.sort),
        include,
      }),
      db.review.count({ where }),
    ]);

    return {
      items: await attachRatings(items, input.currentUserId),
      total,
    };
  },

  async findById(input) {
    const db = getPrismaClient();

    const review = await db.review.findUnique({
      where: { id: input.reviewId },
      include: input.currentUserId
        ? reviewIncludeForUser(input.currentUserId)
        : reviewInclude,
    });

    if (!review) return null;
    const rating = await db.rating.findUnique({
      where: { userId_mediaItemId: { userId: review.userId, mediaItemId: review.mediaItemId } },
      select: { value: true },
    });
    return toMapperInput(review, rating ? Number(rating.value) : null, input.currentUserId === review.userId);
  },

  async updateOwned(input) {
    const db = getPrismaClient();

    const updated = await db.$transaction(async (tx) => {
      const existing = await tx.review.findFirst({
        where: { id: input.reviewId, userId: input.userId },
        select: { mediaItemId: true },
      });
      if (!existing) return false;

      await tx.review.update({
        where: { id: input.reviewId },
        data: { content: input.text },
      });
      await tx.rating.upsert({
        where: {
          userId_mediaItemId: {
            userId: input.userId,
            mediaItemId: existing.mediaItemId,
          },
        },
        create: {
          userId: input.userId,
          mediaItemId: existing.mediaItemId,
          value: input.rating,
        },
        update: { value: input.rating },
      });
      return true;
    });

    if (!updated) return null;

    const review = await db.review.findUnique({
      where: { id: input.reviewId },
      include: reviewInclude,
    });

    if (!review) return null;
    const rating = await db.rating.findUnique({
      where: { userId_mediaItemId: { userId: review.userId, mediaItemId: review.mediaItemId } },
      select: { value: true },
    });
    return toMapperInput(review, rating ? Number(rating.value) : null, true);
  },

  async deleteOwned(input) {
    const result = await getPrismaClient().review.deleteMany({
      where: {
        id: input.reviewId,
        userId: input.userId,
      },
    });

    return result.count > 0;
  },

  async findManyByUser(input) {
    const db = getPrismaClient();
    const where: Prisma.ReviewWhereInput = {
      userId: input.userId,
    };

    const [items, total] = await Promise.all([
      db.review.findMany({
        where,
        skip: (input.page - 1) * input.limit,
        take: input.limit,
        orderBy: getOrderBy(input.sort),
        include: reviewInclude,
      }),
      db.review.count({ where }),
    ]);

    return {
      items: await attachRatings(items),
      total,
    };
  },

  async like(input) {
    const db = getPrismaClient();

    const review = await db.review.findUnique({
      where: { id: input.reviewId },
      select: { id: true, userId: true },
    });

    if (!review) {
      throw new AppError(404, "REVIEW_NOT_FOUND", "Review not found.");
    }

    const existingLike = await db.reviewLike.findUnique({
      where: { reviewId_userId: { reviewId: input.reviewId, userId: input.userId } },
      select: { id: true },
    });

    try {
      await db.reviewLike.upsert({
        where: {
          reviewId_userId: {
            reviewId: input.reviewId,
            userId: input.userId,
          },
        },
        create: {
          reviewId: input.reviewId,
          userId: input.userId,
        },
        update: {},
      });
    } catch (error) {
      if (prismaErrorCode(error) === "P2003") {
        throw new AppError(
          404,
          "USER_NOT_FOUND",
          "User profile not found.",
        );
      }

      throw error;
    }

    if (!existingLike && review.userId !== input.userId) {
      try {
        await notificationsRepository.create({
          recipientId: review.userId,
          actorId: input.userId,
          type: "REVIEW_LIKED",
          entityId: input.reviewId,
          dedupeKey: "review-like:" + input.reviewId + ":" + input.userId,
        });
      } catch {
        // Notification persistence must never fail the review-like action.
      }
    }

    return {
      reviewId: input.reviewId,
      likeCount: await getLikeCount(input.reviewId),
      likedByMe: true,
    };
  },

  async unlike(input) {
    const db = getPrismaClient();

    const review = await db.review.findUnique({
      where: { id: input.reviewId },
      select: { id: true },
    });

    if (!review) {
      throw new AppError(404, "REVIEW_NOT_FOUND", "Review not found.");
    }

    await db.reviewLike.deleteMany({
      where: {
        reviewId: input.reviewId,
        userId: input.userId,
      },
    });

    return {
      reviewId: input.reviewId,
      likeCount: await getLikeCount(input.reviewId),
      likedByMe: false,
    };
  },
};
