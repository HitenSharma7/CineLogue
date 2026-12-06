
import { z } from "zod";

/* =========================================================
   Shared validation schemas
========================================================= */

const pageSchema = z.coerce
  .number()
  .int()
  .min(1)
  .max(1000)
  .default(1);

const limitSchema = z.coerce
  .number()
  .int()
  .min(1)
  .max(50)
  .default(10);

/*
  User and MediaItem IDs are UUIDs according to
  the existing backend architecture brief.
*/

const uuidSchema = z.uuid();

/* =========================================================
   Route parameters
========================================================= */

export const mediaReviewParamsSchema = z.object({
  mediaItemId: uuidSchema,
});

export const reviewIdParamsSchema = z.object({
  reviewId: uuidSchema,
});

export const mediaResolveQuerySchema = z.object({
  imdb: z.string().regex(/^tt\d{7,10}$/).optional(),
  tmdb: z.coerce.number().int().positive().safe().optional(),
}).refine((value) => Boolean(value.imdb || value.tmdb), {
  message: "At least one IMDb or TMDb identifier is required.",
});

export const mediaResolveBodySchema = z.object({
  imdb: z.string().regex(/^tt\d{7,10}$/).optional(),
  tmdb: z.coerce.number().int().positive().safe().optional(),
  title: z.string().trim().min(1).max(300),
  type: z.enum(["movie", "series"]),
  year: z.coerce.number().int().min(1888).max(2100).optional(),
  poster: z.string().url().max(2000).optional(),
}).refine((value) => Boolean(value.imdb || value.tmdb), {
  message: "At least one IMDb or TMDb identifier is required.",
});

export const userReviewParamsSchema = z.object({
  userId: uuidSchema,
});

/* =========================================================
   Create review
========================================================= */

export const createReviewBodySchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(1, "Review cannot be empty.")
      .max(5000, "Review cannot exceed 5000 characters."),
    rating: z.number().int().min(1).max(5),
  })
  .strict();

/* =========================================================
   Update review
========================================================= */

export const updateReviewBodySchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(1, "Review cannot be empty.")
      .max(5000, "Review cannot exceed 5000 characters."),
    rating: z.number().int().min(1).max(5),
  })
  .strict();

/* =========================================================
   Review sorting
========================================================= */

export const reviewSortSchema = z
  .enum(["latest", "oldest", "mostLiked"])
  .default("latest");

/* =========================================================
   Fetch reviews for a movie or series
========================================================= */

export const mediaReviewsQuerySchema = z.object({
  page: pageSchema,
  limit: limitSchema,
  sort: reviewSortSchema,
});

/* =========================================================
   Fetch reviews written by a user
========================================================= */

export const userReviewsQuerySchema = z.object({
  page: pageSchema,
  limit: limitSchema,
  sort: reviewSortSchema,
});

/* =========================================================
   Export inferred TypeScript types
========================================================= */

export type MediaReviewParams = z.infer<
  typeof mediaReviewParamsSchema
>;

export type ReviewIdParams = z.infer<
  typeof reviewIdParamsSchema
>;

export type UserReviewParams = z.infer<
  typeof userReviewParamsSchema
>;

export type CreateReviewBody = z.infer<
  typeof createReviewBodySchema
>;

export type UpdateReviewBody = z.infer<
  typeof updateReviewBodySchema
>;

export type MediaReviewsQuery = z.infer<
  typeof mediaReviewsQuerySchema
>;

export type UserReviewsQuery = z.infer<
  typeof userReviewsQuerySchema
>;
export type MediaResolveQuery = z.infer<
  typeof mediaResolveQuerySchema
>;
export type MediaResolveBody = z.infer<typeof mediaResolveBodySchema>;
