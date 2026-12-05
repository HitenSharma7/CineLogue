import { apiGet, apiPatch } from './apiClient';

export type UserProfile = {
  id: string; username: string; displayName: string; avatarUrl: string | null;
  bio: string | null; createdAt: string; updatedAt: string;
};
export type UserStats = { reviews: number; ratings: number; watchlist: number; watched: number };
export type MediaSummary = { id: string; title: string; mediaType: string; year: number | null; posterUrl: string | null };
export type UserReview = { id: string; content: string; createdAt: string; updatedAt: string; mediaItem: MediaSummary; _count: { likes: number } };
export type UserRating = { id: string; value: number; createdAt: string; updatedAt: string; mediaItem: MediaSummary };
type Envelope<T> = { success: boolean; data: T };

export async function getMyProfile(token: string) {
  const r = await apiGet('/api/v1/users/me', { token }) as Envelope<{ profile: UserProfile }>;
  return r.data.profile;
}
export async function updateMyProfile(token: string, patch: Partial<Pick<UserProfile, 'username'|'displayName'|'avatarUrl'|'bio'>>) {
  const r = await apiPatch('/api/v1/users/me', patch, token) as Envelope<{ profile: UserProfile }>;
  return r.data.profile;
}
export async function getUserProfile(id: string) {
  const r = await apiGet(`/api/v1/users/${encodeURIComponent(id)}`) as Envelope<{ profile: UserProfile & { stats: UserStats } }>;
  return r.data.profile;
}
export async function getUserReviews(id: string) {
  const r = await apiGet(`/api/v1/users/${encodeURIComponent(id)}/reviews`, { query: { page: 1, limit: 10 } }) as Envelope<{ reviews: UserReview[] }>;
  return r.data.reviews;
}
export async function getUserRatings(id: string) {
  const r = await apiGet(`/api/v1/users/${encodeURIComponent(id)}/ratings`, { query: { page: 1, limit: 10 } }) as Envelope<{ ratings: UserRating[] }>;
  return r.data.ratings;
}

export type UserSearchResult = Pick<UserProfile, 'id' | 'username' | 'displayName' | 'avatarUrl' | 'bio'>;
export async function searchUsers(q: string) {
  const r = await apiGet('/api/v1/users/search', { query: { q, page: 1, limit: 30 } }) as Envelope<{ users: UserSearchResult[] }>;
  return r.data.users;
}
