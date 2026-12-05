import { apiGet, apiPost, apiPostPublic, ApiError } from '@/services/apiClient';

export type ReviewAuthor = {
  id: string;
  username: string;
  displayName: string | null;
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
  likeCount: number;
  likedByMe: boolean;
};

type ApiEnvelope<T> = { success: true; data: T };
type ReviewList = { reviews: Review[]; pagination: { page: number; limit: number; total: number; pages: number } };

function unwrap<T>(value: unknown): T {
  if (!value || typeof value !== 'object' || !('success' in value) || value.success !== true || !('data' in value)) {
    throw new ApiError('invalid-response', 'Unexpected reviews response from the server.');
  }
  return (value as ApiEnvelope<T>).data;
}

export async function resolveReviewMediaId(
  title: {
    ids: { imdb: string | null; tmdb: number | null };
    title: string;
    type: string | null;
    year: number | null;
    poster: string | null;
  },
  token?: string | null,
): Promise<string | null> {
  const query = { imdb: title.ids.imdb ?? undefined, tmdb: title.ids.tmdb ?? undefined };
  const lookup = await apiGet('/api/v1/reviews/media/resolve', { query });
  const existing = unwrap<{ mediaItemId: string | null }>(lookup);
  if (existing.mediaItemId) return existing.mediaItemId;
  if (!token) return null;

  const created = await apiPost('/api/v1/reviews/media/resolve', {
    ...query,
    title: title.title,
    type: title.type === 'series' ? 'series' : 'movie',
    year: title.year ?? undefined,
    poster: title.poster ?? undefined,
  }, token);
  const data = unwrap<{ mediaItemId: string }>(created);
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
