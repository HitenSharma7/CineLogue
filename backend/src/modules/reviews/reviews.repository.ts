
import { AppError } from "../../utils/AppError";

import type { ReviewMapperInput } from "./reviews.mapper";
import type {
  ReviewLikeResponse,
  ReviewSort,
} from "./reviews.types";

/* =========================================================
   Repository input types
========================================================= */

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

/* =========================================================
   Repository contract
========================================================= */

export interface ReviewsRepository {
  create(
    input: CreateReviewRecord,
  ): Promise<ReviewMapperInput>;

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

  like(
    input: ReviewLikeQuery,
  ): Promise<ReviewLikeResponse>;

  unlike(
    input: ReviewLikeQuery,
  ): Promise<ReviewLikeResponse>;
}

/* =========================================================
   Temporary implementation
========================================================= */

/**
 * This is intentionally not connected to Prisma yet.
 *
 * Replace these methods with real Prisma queries after
 * confirming the actual schema and relation names.
 *
 * Do not deploy this placeholder as a working reviews API.
 */

function notImplemented(): never {
  throw new AppError(
    501,
    "REVIEWS_DATABASE_NOT_CONFIGURED",
    "Reviews database operations have not been configured yet.",
  );
}

export const reviewsRepository: ReviewsRepository = {
  async create(_input) {
    return notImplemented();
  },

  async findManyByMedia(_input) {
    return notImplemented();
  },

  async findById(_input) {
    return notImplemented();
  },

  async updateOwned(_input) {
    return notImplemented();
  },

  async deleteOwned(_input) {
    return notImplemented();
  },

  async findManyByUser(_input) {
    return notImplemented();
  },

  async like(_input) {
    return notImplemented();
  },

  async unlike(_input) {
    return notImplemented();
  },
};
