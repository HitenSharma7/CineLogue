
import type {
  ReviewAuthor,
  ReviewResponse,
} from "./reviews.types";

/* =========================================================
   Normalized mapper input
========================================================= */

/**
 * This is an intermediate application-level structure.
 *
 * The service layer will convert the actual Prisma result
 * into this structure once the schema is available.
 *
 * This avoids coupling the mapper to unknown Prisma
 * relation names.
 */
export interface ReviewMapperInput {
  id: string;
  mediaItemId: string;
  userId: string;
  text: string;
  rating: number | null;
  createdAt: Date | string;
  updatedAt: Date | string;

  author: ReviewAuthor;

  likeCount: number;
  likedByMe: boolean;
  isMine: boolean;
}

/* =========================================================
   Date normalization
========================================================= */

function toISOString(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid review date received from database.");
  }

  return date.toISOString();
}

/* =========================================================
   Review mapper
========================================================= */

/**
 * Converts normalized review data into the public API DTO.
 *
 * Private user information and internal authentication
 * identifiers are intentionally excluded.
 */
export function mapReview(
  review: ReviewMapperInput,
): ReviewResponse {
  return {
    id: review.id,
    mediaItemId: review.mediaItemId,
    userId: review.userId,
    text: review.text,
    rating: review.rating,

    createdAt: toISOString(review.createdAt),
    updatedAt: toISOString(review.updatedAt),

    author: {
      id: review.author.id,
      username: review.author.username,
      displayName: review.author.displayName,
      avatarUrl: review.author.avatarUrl,
    },
    isMine: review.isMine,

    likeCount: review.likeCount,
    likedByMe: review.likedByMe,
  };
}

/* =========================================================
   Review collection mapper
========================================================= */

export function mapReviews(
  reviews: ReviewMapperInput[],
): ReviewResponse[] {
  return reviews.map(mapReview);
}
