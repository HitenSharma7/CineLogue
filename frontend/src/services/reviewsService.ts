import { apiDelete, apiGet, apiPatch, apiPost, ApiError } from '@/services/apiClient';

export type ReviewAuthor = {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
};

export type Review = {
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
};

type ApiEnvelope<T> = { success: true; data: T };
type ReviewList = {
  reviews: Review[];
  pagination: { page: number; limit: number; total: number; pages: number };
};

function unwrap<T>(value: unknown): T {
  if (!value || typeof value !== 'object' || !('success' in value) || value.success !== true || !('data' in value)) {
    throw new ApiError('invalid-response', 'Unexpected reviews response from the server.');
  }
  return (value as ApiEnvelope<T>).data;
}

export type ReviewTitleMetadata = {
  ids: { imdb: string | null; tmdb: number | null };
  title: string;
  type: string | null;
  year: number | null;
  poster: string | null;
};

function externalTitleIds(title: ReviewTitleMetadata) {
  return { imdb: title.ids.imdb ?? undefined, tmdb: title.ids.tmdb ?? undefined };
}

export async function resolveReviewMediaId(title: ReviewTitleMetadata): Promise<string | null> {
  const lookup = await apiGet('/api/v1/reviews/media/resolve', {
    query: externalTitleIds(title),
  });
  const existing = unwrap<{ mediaItemId: string | null }>(lookup);
  return existing.mediaItemId ?? null;
}

export async function createReviewMediaItem(title: ReviewTitleMetadata, token: string): Promise<string> {
  const response = await apiPost('/api/v1/reviews/media/resolve', {
    ...externalTitleIds(title),
    title: title.title,
    type: title.type === 'series' ? 'series' : 'movie',
    year: title.year ?? undefined,
    poster: title.poster ?? undefined,
  }, token);
  const data = unwrap<{ mediaItemId: string }>(response);
  if (!data.mediaItemId) throw new ApiError('invalid-response', 'The server did not return a catalogue media ID.');
  return data.mediaItemId;
}

export async function getMediaReviews(
  mediaItemId: string,
  token?: string | null,
  sort: 'latest' | 'mostLiked' = 'latest',
): Promise<ReviewList> {
  const response = await apiGet(`/api/v1/reviews/media/${mediaItemId}`, {
    query: { page: 1, limit: 50, sort },
    token: token ?? undefined,
  });
  return unwrap<ReviewList>(response);
}

export async function publishMediaReview(
  mediaItemId: string,
  input: { text: string; rating: number },
  token: string,
): Promise<Review> {
  const response = await apiPost(`/api/v1/reviews/media/${mediaItemId}`, input, token);
  return unwrap<Review>(response);
}

/** Update a review owned by the authenticated user. */
export async function updateMediaReview(
  reviewId: string,
  input: { text: string; rating: number },
  token: string,
): Promise<Review> {
  const response = await apiPatch(`/api/v1/reviews/${encodeURIComponent(reviewId)}`, input, token);
  return unwrap<Review>(response);
}

/** Delete a review owned by the authenticated user. */
export async function deleteMediaReview(reviewId: string, token: string): Promise<void> {
  await apiDelete(`/api/v1/reviews/${encodeURIComponent(reviewId)}`, token);
}

export type ReviewLikeResult = {
  reviewId: string;
  likeCount: number;
  likedByMe: boolean;
};

/** Like a review. The server uses the unique review/user pair to make this idempotent. */
export async function likeReview(reviewId: string, token: string): Promise<ReviewLikeResult> {
  const response = await apiPost(`/api/v1/reviews/${encodeURIComponent(reviewId)}/like`, {}, token);
  return unwrap<ReviewLikeResult>(response);
}

/** Unlike a review. Repeating this request is safe and leaves the review unliked. */
export async function unlikeReview(reviewId: string, token: string): Promise<void> {
  await apiDelete(`/api/v1/reviews/${encodeURIComponent(reviewId)}/like`, token);
}
