
/* =========================================================
   Review module types
========================================================= */

/**
 * Sorting options supported by the Review API.
 */
export type ReviewSort = "latest" | "oldest" | "mostLiked";

/**
 * Review author information exposed to the frontend.
 *
 * Only public profile information should be returned.
 * Never expose Clerk IDs or private account information.
 */
export interface ReviewAuthor {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
}

/**
 * Review response returned by the API.
 *
 * This is an API DTO, not a Prisma model.
 * Star rating is read from the separate Rating model.
 */
export interface ReviewResponse {
  id: string;
  mediaItemId: string;
  userId: string;
  text: string;
  rating: number | null;
  createdAt: string;
  updatedAt: string;
  author: ReviewAuthor;
  isMine: boolean;
  likeCount: number;
  likedByMe: boolean;
}

/**
 * Pagination metadata.
 * Follows the existing movies module convention.
 */
export interface ReviewPagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

/**
 * Response data for fetching reviews of a movie or series.
 */
export interface MediaReviewsResponse {
  reviews: ReviewResponse[];
  pagination: ReviewPagination;
}

/**
 * Response data for fetching reviews written by a user.
 */
export interface UserReviewsResponse {
  reviews: ReviewResponse[];
  pagination: ReviewPagination;
}

/**
 * Data required to create a review.
 */
export interface CreateReviewInput {
  text: string;
  rating: number;
}

/**
 * Data allowed when updating a review.
 */
export interface UpdateReviewInput {
  text: string;
  rating: number;
}

/**
 * Like/unlike operation response.
 */
export interface ReviewLikeResponse {
  reviewId: string;
  likeCount: number;
  likedByMe: boolean;
}

/**
 * Standard success response used by the API.
 */
export interface ReviewSuccessResponse<T> {
  success: true;
  data: T;
}
