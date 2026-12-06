
import { Router } from "express";
import { optionalCineLogueUser, requireCineLogueUser } from "../../middleware/clerkAuth";

import { validate } from "../../middleware/validate";

import {
  mediaReviewParamsSchema,
  reviewIdParamsSchema,
  userReviewParamsSchema,
  createReviewBodySchema,
  updateReviewBodySchema,
  mediaReviewsQuerySchema,
  userReviewsQuerySchema,
  mediaResolveBodySchema,
  mediaResolveQuerySchema,
} from "./reviews.validation";

import {
  createReview,
  getMediaReviews,
  getReviewById,
  updateReview,
  deleteReview,
  getUserReviews,
  likeReview,
  unlikeReview,
  resolveMediaItem,
  getResolvedMediaItem,
} from "./reviews.controller";

const router = Router();

/* =========================================================
   Media reviews
========================================================= */

// Public lookup is read-only; it never creates arbitrary catalogue rows.
router.get(
  "/media/resolve",
  validate({ query: mediaResolveQuerySchema }),
  getResolvedMediaItem,
);

// Only an authenticated CineLogue user may create a missing catalogue record.
router.post(
  "/media/resolve",
  requireCineLogueUser,
  validate({ body: mediaResolveBodySchema }),
  resolveMediaItem,
);

// Fetch reviews for a movie or series.
router.get(
  "/media/:mediaItemId",
  optionalCineLogueUser,
  validate({
    params: mediaReviewParamsSchema,
    query: mediaReviewsQuerySchema,
  }),
  getMediaReviews,
);

// Create a review for a movie or series.
router.post(
  "/media/:mediaItemId",
  requireCineLogueUser,
  validate({
    params: mediaReviewParamsSchema,
    body: createReviewBodySchema,
  }),
  createReview,
);

/* =========================================================
   User reviews
========================================================= */

// Keep this before /:reviewId to avoid route conflicts.
router.get(
  "/user/:userId",
  validate({
    params: userReviewParamsSchema,
    query: userReviewsQuerySchema,
  }),
  getUserReviews,
);

/* =========================================================
   Individual review operations
========================================================= */

router.get(
  "/:reviewId",
  validate({
    params: reviewIdParamsSchema,
  }),
  getReviewById,
);

router.patch(
  "/:reviewId",
  requireCineLogueUser,
  validate({
    params: reviewIdParamsSchema,
    body: updateReviewBodySchema,
  }),
  updateReview,
);

router.delete(
  "/:reviewId",
  requireCineLogueUser,
  validate({
    params: reviewIdParamsSchema,
  }),
  deleteReview,
);

/* =========================================================
   Review likes
========================================================= */

router.post(
  "/:reviewId/like",
  requireCineLogueUser,
  validate({
    params: reviewIdParamsSchema,
  }),
  likeReview,
);

router.delete(
  "/:reviewId/like",
  requireCineLogueUser,
  validate({
    params: reviewIdParamsSchema,
  }),
  unlikeReview,
);

export default router;
