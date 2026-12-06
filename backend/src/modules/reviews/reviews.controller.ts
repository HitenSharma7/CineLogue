
import type { RequestHandler } from "express";

import { getValidated } from "../../middleware/validate";
import { AppError } from "../../utils/AppError";

import {
  createMediaReview,
  fetchMediaReviews,
  fetchReviewById,
  editReview,
  removeReview,
  fetchUserReviews,
  addReviewLike,
  removeReviewLike,
  resolveMediaItemId,
  findMediaItemId,
} from "./reviews.service";

import type {
  MediaReviewParams,
  ReviewIdParams,
  UserReviewParams,
  CreateReviewBody,
  UpdateReviewBody,
  MediaReviewsQuery,
  UserReviewsQuery,
  MediaResolveBody,
  MediaResolveQuery,
} from "./reviews.validation";

/* =========================================================
   Authentication helper
========================================================= */

/**
 * Authentication middleware must set:
 *
 * res.locals.authenticatedUserId
 *
 * This must be the internal User UUID resolved from
 * the authenticated Clerk user.
 *
 * Never accept userId from the request body for ownership.
 */

function getAuthenticatedUserId(
  res: Parameters<RequestHandler>[1],
): string {
  const userId = res.locals.authenticatedUserId;

  if (typeof userId !== "string" || userId.length === 0) {
    throw new AppError(
      401,
      "UNAUTHORIZED",
      "Authentication is required.",
    );
  }

  return userId;
}

/* =========================================================
   Resolve external title IDs to internal MediaItem UUID
========================================================= */

export const getResolvedMediaItem: RequestHandler = async (_req, res) => {
  const query = getValidated<MediaResolveQuery>(res, "query");
  const mediaItemId = await findMediaItemId(query);
  res.status(200).json({
    success: true,
    data: { mediaItemId },
  });
};

export const resolveMediaItem: RequestHandler = async (_req, res) => {
  const body = getValidated<MediaResolveBody>(res, "body");
  const mediaItemId = await resolveMediaItemId(body);
  res.status(200).json({
    success: true,
    data: { mediaItemId },
  });
};

/* =========================================================
   Create review
========================================================= */

export const createReview: RequestHandler = async (_req, res) => {
  const userId = getAuthenticatedUserId(res);

  const params = getValidated<MediaReviewParams>(
    res,
    "params",
  );

  const body = getValidated<CreateReviewBody>(
    res,
    "body",
  );

  const result = await createMediaReview({
    userId,
    mediaItemId: params.mediaItemId,
    text: body.text,
    rating: body.rating,
  });

  res.status(201).json({
    success: true,
    data: result,
  });
};

/* =========================================================
   Fetch media reviews
========================================================= */

export const getMediaReviews: RequestHandler = async (_req, res) => {
  const params = getValidated<MediaReviewParams>(
    res,
    "params",
  );

  const query = getValidated<MediaReviewsQuery>(
    res,
    "query",
  );

  // Optional authentication for public review browsing.
  const userId =
    typeof res.locals.authenticatedUserId === "string"
      ? res.locals.authenticatedUserId
      : null;

  const result = await fetchMediaReviews({
    mediaItemId: params.mediaItemId,
    currentUserId: userId,
    page: query.page,
    limit: query.limit,
    sort: query.sort,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
};

/* =========================================================
   Fetch individual review
========================================================= */

export const getReviewById: RequestHandler = async (_req, res) => {
  const params = getValidated<ReviewIdParams>(
    res,
    "params",
  );

  const userId =
    typeof res.locals.authenticatedUserId === "string"
      ? res.locals.authenticatedUserId
      : null;

  const result = await fetchReviewById({
    reviewId: params.reviewId,
    currentUserId: userId,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
};

/* =========================================================
   Update review
========================================================= */

export const updateReview: RequestHandler = async (_req, res) => {
  const userId = getAuthenticatedUserId(res);

  const params = getValidated<ReviewIdParams>(
    res,
    "params",
  );

  const body = getValidated<UpdateReviewBody>(
    res,
    "body",
  );

  const result = await editReview({
    reviewId: params.reviewId,
    userId,
    text: body.text,
    rating: body.rating,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
};

/* =========================================================
   Delete review
========================================================= */

export const deleteReview: RequestHandler = async (_req, res) => {
  const userId = getAuthenticatedUserId(res);

  const params = getValidated<ReviewIdParams>(
    res,
    "params",
  );

  await removeReview({
    reviewId: params.reviewId,
    userId,
  });

  res.status(200).json({
    success: true,
    data: {
      message: "Review deleted successfully.",
    },
  });
};

/* =========================================================
   Fetch reviews by user
========================================================= */

export const getUserReviews: RequestHandler = async (_req, res) => {
  const params = getValidated<UserReviewParams>(
    res,
    "params",
  );

  const query = getValidated<UserReviewsQuery>(
    res,
    "query",
  );

  const result = await fetchUserReviews({
    userId: params.userId,
    page: query.page,
    limit: query.limit,
    sort: query.sort,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
};

/* =========================================================
   Like review
========================================================= */

export const likeReview: RequestHandler = async (_req, res) => {
  const userId = getAuthenticatedUserId(res);

  const params = getValidated<ReviewIdParams>(
    res,
    "params",
  );

  const result = await addReviewLike({
    reviewId: params.reviewId,
    userId,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
};

/* =========================================================
   Unlike review
========================================================= */

export const unlikeReview: RequestHandler = async (_req, res) => {
  const userId = getAuthenticatedUserId(res);

  const params = getValidated<ReviewIdParams>(
    res,
    "params",
  );

  const result = await removeReviewLike({
    reviewId: params.reviewId,
    userId,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
};
