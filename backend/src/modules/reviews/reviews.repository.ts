
import { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";

import type { ReviewMapperInput } from "./reviews.mapper";
import type {
  ReviewLikeResponse,
  ReviewSort,
} from "./reviews.types";

export interface CreateReviewRecord {
  userId: string;
  mediaItemId: string;
  text: string;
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

  findById(
    input: FindReviewQuery,
  ): Promise<ReviewMapperInput | null>;

  updateOwned(
    input: UpdateOwnedReview,
  ): Promise<ReviewMapperInput | null>;

  deleteOwned(
    input: DeleteOwnedReview,
  ): Promise<boolean>;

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

type ReviewRecord = {
  id: string;
  userId: string;
  mediaItemId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    username: string;
    displayName: string;
  };
  _count: {
    likes: number;
  };
  likes?: { id: string }[];
};

function toMapperInput(
  review: ReviewRecord,
): ReviewMapperInput {
  return {
    id: review.id,
    userId: review.userId,
    mediaItemId: review.mediaItemId,

    // Database uses content, API uses text.
    text: review.content,

    createdAt: review.createdAt,
    updatedAt: review.updatedAt,

    author: {
      id: review.user.id,
      username: review.user.username,
      displayName: review.user.displayName,
    },

    likeCount: review._count.likes,
    likedByMe: (review.likes?.length ?? 0) > 0,
  };
}

function getOrderBy(
  sort: ReviewSort,
): Prisma.ReviewOrderByWithRelationInput[] {
  switch (sort) {
    case "oldest":
      return [{ createdAt: "asc" }];

    case "mostLiked":
      return [
        { likes: { _count: "desc" } },
        { createdAt: "desc" },
      ];

    case "latest":
    default:
      return [{ createdAt: "desc" }];
  }
}

function getPrismaErrorCode(error: unknown): string | undefined {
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

export const reviewsRepository: ReviewsRepository = {

  // CREATE REVIEW
  async create(input) {
    const [user, media] = await Promise.all([
      prisma.user.findUnique({
        where: { id: input.userId },
        select: { id: true },
      }),
      prisma.mediaItem.findUnique({
        where: { id: input.mediaItemId },
        select: { id: true },
      }),
    ]);

    if (!user) {
      throw new AppError(
        404,
        "USER_NOT_FOUND",
        "User profile not found.",
      );
    }

    if (!media) {
      throw new AppError(
        404,
        "MEDIA_NOT_FOUND",
        "Media item not found.",
      );
    }

    try {
      const review = await prisma.review.create({
        data: {
          userId: input.userId,
          mediaItemId: input.mediaItemId,
          content: input.text,
        },
        include: reviewInclude,
      });

      return toMapperInput(review);
    } catch (error) {
      if (getPrismaErrorCode(error) === "P2002") {
        throw new AppError(
          409,
          "REVIEW_ALREADY_EXISTS",
          "You have already reviewed this title.",
        );
      }

      throw error;
    }
  },

  // GET REVIEWS FOR MEDIA
  async findManyByMedia(input) {
    const where = {
      mediaItemId: input.mediaItemId,
    };

    const include = input.currentUserId
      ? reviewIncludeForUser(input.currentUserId)
      : reviewInclude;

    const [items, total] = await Promise.all([
      prisma.review.findMany({
        where,
        skip: (input.page - 1) * input.limit,
        take: input.limit,
        orderBy: getOrderBy(input.sort),
        include,
      }),

      prisma.review.count({ where }),
    ]);

    return {
      items: items.map((item) => toMapperInput(item)),
      total,
    };
  },

  // GET SINGLE REVIEW
  async findById(input) {
    const review = await prisma.review.findUnique({
      where: {
        id: input.reviewId,
      },
      include: input.currentUserId
        ? reviewIncludeForUser(input.currentUserId)
        : reviewInclude,
    });

    return review ? toMapperInput(review) : null;
  },

  // UPDATE OWN REVIEW
  async updateOwned(input) {
    const result = await prisma.review.updateMany({
      where: {
        id: input.reviewId,
        userId: input.userId,
      },
      data: {
        content: input.text,
      },
    });

    if (result.count === 0) {
      return null;
    }

    const review = await prisma.review.findUnique({
      where: { id: input.reviewId },
      include: reviewInclude,
    });

    return review ? toMapperInput(review) : null;
  },

  // DELETE OWN REVIEW
  async deleteOwned(input) {
    const result = await prisma.review.deleteMany({
      where: {
        id: input.reviewId,
        userId: input.userId,
      },
    });

    return result.count > 0;
  },

  // GET USER REVIEWS
  async findManyByUser(input) {
    const where = {
      userId: input.userId,
    };

    const [items, total] = await Promise.all([
      prisma.review.findMany({
        where,
        skip: (input.page - 1) * input.limit,
        take: input.limit,
        orderBy: getOrderBy(input.sort),
        include: reviewInclude,
      }),

      prisma.review.count({ where }),
    ]);

    return {
      items: items.map((item) => toMapperInput(item)),
      total,
    };
  },

  // LIKE REVIEW
  async like(input) {
    const review = await prisma.review.findUnique({
      where: { id: input.reviewId },
      select: { id: true },
    });

    if (!review) {
      throw new AppError(
        404,
        "REVIEW_NOT_FOUND",
        "Review not found.",
      );
    }

    await prisma.reviewLike.upsert({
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

    const likeCount = await prisma.reviewLike.count({
      where: { reviewId: input.reviewId },
    });

    return {
      reviewId: input.reviewId,
      likeCount,
      likedByMe: true,
    };
  },

  // UNLIKE REVIEW
  async unlike(input) {
    const review = await prisma.review.findUnique({
      where: { id: input.reviewId },
      select: { id: true },
    });

    if (!review) {
      throw new AppError(
        404,
        "REVIEW_NOT_FOUND",
        "Review not found.",
      );
    }

    await prisma.reviewLike.deleteMany({
      where: {
        reviewId: input.reviewId,
        userId: input.userId,
      },
    });

    const likeCount = await prisma.reviewLike.count({
      where: { reviewId: input.reviewId },
    });

    return {
      reviewId: input.reviewId,
      likeCount,
      likedByMe: false,
    };
  },
};
