
import { AppError } from "../../utils/AppError";

import { mapReview, mapReviews } from "./reviews.mapper";
import { reviewsRepository } from "./reviews.repository";
import { getPrismaClient } from "../../lib/prisma";

import type {
  MediaReviewParams,
  ReviewIdParams,
  UserReviewParams,
  CreateReviewBody,
  UpdateReviewBody,
  MediaReviewsQuery,
  UserReviewsQuery,
} from "./reviews.validation";

import type {
  ReviewMapperInput,
} from "./reviews.mapper";

import type {
  MediaReviewsResponse,
  UserReviewsResponse,
  ReviewResponse,
  ReviewLikeResponse,
  ReviewSort,
} from "./reviews.types";

/* =========================================================
   Service input types
========================================================= */

type CreateMediaReviewInput = {
  userId: string;
  mediaItemId: string;
  text: string;
  rating: number;
};

type FetchMediaReviewsInput = {
  mediaItemId: string;
  currentUserId: string | null;
  page: number;
  limit: number;
  sort: ReviewSort;
};

type FetchReviewInput = {
  reviewId: string;
  currentUserId: string | null;
};

type EditReviewInput = {
  reviewId: string;
  userId: string;
  text: string;
};

type RemoveReviewInput = {
  reviewId: string;
  userId: string;
};

type FetchUserReviewsInput = {
  userId: string;
  page: number;
  limit: number;
  sort: ReviewSort;
};

type ReviewLikeInput = {
  reviewId: string;
  userId: string;
};

/* =========================================================
   Pagination helper
========================================================= */

function createPagination(
  page: number,
  limit: number,
  total: number,
) {
  return {
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
  };
}

/* =========================================================
   Create review
========================================================= */

export async function createMediaReview(
  input: CreateMediaReviewInput,
): Promise<ReviewResponse> {
  const review = await reviewsRepository.create({
    userId: input.userId,
    mediaItemId: input.mediaItemId,
    text: input.text,
    rating: input.rating,
  });

  return mapReview(review);
}

/* =========================================================
   Resolve external provider IDs to the internal catalogue UUID
========================================================= */

export async function resolveMediaItemId(input: {
  imdb?: string;
  tmdb?: number;
}): Promise<string> {
  const externalIds = [
    ...(input.imdb ? [{ provider: "IMDB" as const, externalId: input.imdb }] : []),
    ...(input.tmdb ? [{ provider: "TMDB" as const, externalId: String(input.tmdb) }] : []),
  ];

  const matches = await getPrismaClient().externalMediaId.findMany({
    where: { OR: externalIds },
    select: { mediaItemId: true },
    take: 3,
  });

  const ids = [...new Set(matches.map((match) => match.mediaItemId))];

  if (ids.length === 0) {
    throw new AppError(
      404,
      "MEDIA_NOT_INDEXED",
      "This title is not available in the CineLogue catalogue yet.",
    );
  }

  if (ids.length > 1) {
    throw new AppError(
      409,
      "MEDIA_ID_CONFLICT",
      "The supplied external identifiers point to different catalogue titles.",
    );
  }

  return ids[0];
}

/* =========================================================
   Fetch reviews for a media item
========================================================= */

export async function fetchMediaReviews(
  input: FetchMediaReviewsInput,
): Promise<MediaReviewsResponse> {
  const result = await reviewsRepository.findManyByMedia({
    mediaItemId: input.mediaItemId,
    currentUserId: input.currentUserId,
    page: input.page,
    limit: input.limit,
    sort: input.sort,
  });

  return {
    reviews: mapReviews(result.items),
    pagination: createPagination(
      input.page,
      input.limit,
      result.total,
    ),
  };
}

/* =========================================================
   Fetch one review
========================================================= */

export async function fetchReviewById(
  input: FetchReviewInput,
): Promise<ReviewResponse> {
  const review = await reviewsRepository.findById({
    reviewId: input.reviewId,
    currentUserId: input.currentUserId,
  });

  if (!review) {
    throw new AppError(
      404,
      "REVIEW_NOT_FOUND",
      "Review not found.",
    );
  }

  return mapReview(review);
}

/* =========================================================
   Update review
========================================================= */

export async function editReview(
  input: EditReviewInput,
): Promise<ReviewResponse> {
  const review = await reviewsRepository.updateOwned({
    reviewId: input.reviewId,
    userId: input.userId,
    text: input.text,
  });

  if (!review) {
    throw new AppError(
      404,
      "REVIEW_NOT_FOUND",
      "Review not found or you do not have permission to edit it.",
    );
  }

  return mapReview(review);
}

/* =========================================================
   Delete review
========================================================= */

export async function removeReview(
  input: RemoveReviewInput,
): Promise<void> {
  const deleted = await reviewsRepository.deleteOwned({
    reviewId: input.reviewId,
    userId: input.userId,
  });

  if (!deleted) {
    throw new AppError(
      404,
      "REVIEW_NOT_FOUND",
      "Review not found or you do not have permission to delete it.",
    );
  }
}

/* =========================================================
   Fetch reviews by user
========================================================= */

export async function fetchUserReviews(
  input: FetchUserReviewsInput,
): Promise<UserReviewsResponse> {
  const result = await reviewsRepository.findManyByUser({
    userId: input.userId,
    page: input.page,
    limit: input.limit,
    sort: input.sort,
  });

  return {
    reviews: mapReviews(result.items),
    pagination: createPagination(
      input.page,
      input.limit,
      result.total,
    ),
  };
}

/* =========================================================
   Like review
========================================================= */

export async function addReviewLike(
  input: ReviewLikeInput,
): Promise<ReviewLikeResponse> {
  return reviewsRepository.like({
    reviewId: input.reviewId,
    userId: input.userId,
  });
}

/* =========================================================
   Unlike review
========================================================= */

export async function removeReviewLike(
  input: ReviewLikeInput,
): Promise<ReviewLikeResponse> {
  return reviewsRepository.unlike({
    reviewId: input.reviewId,
    userId: input.userId,
  });
}
