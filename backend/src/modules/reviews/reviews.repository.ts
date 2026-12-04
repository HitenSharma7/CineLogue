
import { prisma } from "../../config/prisma";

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
  findManyByMedia(input: FindMediaReviewsQuery): Promise<PaginatedReviewRecords>;
  findById(input: FindReviewQuery): Promise<ReviewMapperInput | null>;
  updateOwned(input: UpdateOwnedReview): Promise<ReviewMapperInput | null>;
  deleteOwned(input: DeleteOwnedReview): Promise<boolean>;
  findManyByUser(input: FindUserReviewsQuery): Promise<PaginatedReviewRecords>;
  like(input: ReviewLikeQuery): Promise<ReviewLikeResponse>;
  unlike(input: ReviewLikeQuery): Promise<ReviewLikeResponse>;
}

const includeReview = (currentUserId: string | null) => ({
  user: {
    select: {
      id: true,
      username: true,
      displayName: true,
    },
  },
  _count: {
    select: { likes: true },
  },
  likes: {
    where: currentUserId
      ? { userId: currentUserId }
      : { id: "00000000-0000-0000-0000-000000000000" },
    select: { id: true },
  },
});

function toMapperInput(row: any): ReviewMapperInput {
  return {
    id: row.id,
    mediaItemId: row.mediaItemId,
    userId: row.userId,
    text: row.content,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    author: {
      id: row.user.id,
      username: row.user.username,
      displayName: row.user.displayName,
    },
    likeCount: row._count.likes,
    likedByMe: row.likes.length > 0,
  };
}

function sortOrder(sort: ReviewSort): any {
  if (sort === "oldest") {
    return [{ createdAt: "asc" }];
  }

  if (sort === "mostLiked") {
    return [
      { likes: { _count: "desc" } },
      { createdAt: "desc" },
    ];
  }

  return [{ createdAt: "desc" }];
}

async function getLikeState(
  reviewId: string,
  userId: string,
): Promise<ReviewLikeResponse> {
  const [likeCount, liked] = await Promise.all([
    prisma.reviewLike.count({ where: { reviewId } }),
    prisma.reviewLike.findUnique({
      where: {
        reviewId_userId: { reviewId, userId },
      },
      select: { id: true },
    }),
  ]);

  return {
    reviewId,
    likeCount,
    likedByMe: Boolean(liked),
  };
}

export const reviewsRepository: ReviewsRepository = {
  async create(input) {
    const row = await prisma.review.create({
      data: {
        userId: input.userId,
        mediaItemId: input.mediaItemId,
        content: input.text,
      },
      include: includeReview(input.userId),
    });

    return toMapperInput(row);
  },

  async findManyByMedia(input) {
    const where = {
      mediaItemId: input.mediaItemId,
    };

    const [rows, total] = await Promise.all([
      prisma.review.findMany({
        where,
        skip: (input.page - 1) * input.limit,
        take: input.limit,
        orderBy: sortOrder(input.sort),
        include: includeReview(input.currentUserId),
      }),
      prisma.review.count({ where }),
    ]);

    return {
      items: rows.map(toMapperInput),
      total,
    };
  },

  async findById(input) {
    const row = await prisma.review.findUnique({
      where: { id: input.reviewId },
      include: includeReview(input.currentUserId),
    });

    return row ? toMapperInput(row) : null;
  },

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

    const row = await prisma.review.findUnique({
      where: { id: input.reviewId },
      include: includeReview(input.userId),
    });

    return row ? toMapperInput(row) : null;
  },

  async deleteOwned(input) {
    const result = await prisma.review.deleteMany({
      where: {
        id: input.reviewId,
        userId: input.userId,
      },
    });

    return result.count > 0;
  },

  async findManyByUser(input) {
    const where = {
      userId: input.userId,
    };

    const [rows, total] = await Promise.all([
      prisma.review.findMany({
        where,
        skip: (input.page - 1) * input.limit,
        take: input.limit,
        orderBy: sortOrder(input.sort),
        include: includeReview(null),
      }),
      prisma.review.count({ where }),
    ]);

    return {
      items: rows.map(toMapperInput),
      total,
    };
  },

  async like(input) {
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

    return getLikeState(input.reviewId, input.userId);
  },

  async unlike(input) {
    await prisma.reviewLike.deleteMany({
      where: {
        reviewId: input.reviewId,
        userId: input.userId,
      },
    });

    return getLikeState(input.reviewId, input.userId);
  },
};
