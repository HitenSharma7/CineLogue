import { apiDelete, apiGet, apiPost } from "./apiClient";

export type RelationshipStatus = "NONE" | "FRIENDS" | "OUTGOING_PENDING" | "INCOMING_PENDING" | "REJECTED";
export type SocialPerson = { id: string; username: string; displayName: string; avatarUrl: string | null; requestId?: string };
type Envelope<T> = { success: boolean; data: T };
type Page<T> = { pagination: { page: number; limit: number; total: number; pages: number } } & T;
async function get<T>(path: string, token: string) { const r = await apiGet(path, { token }) as Envelope<T>; return r.data; }
async function post<T>(path: string, token: string) { const r = await apiPost(path, {}, token) as Envelope<T>; return r.data; }
export async function sendFriendRequest(token: string, userId: string) {
  return post<{ status: RelationshipStatus; requestId: string }>(`/api/v1/social/requests/${encodeURIComponent(userId)}`, token);
}
export async function acceptFriendRequest(token: string, requestId: string) {
  return post<{ status: "ACCEPTED"; requestId: string }>(`/api/v1/social/requests/${encodeURIComponent(requestId)}/accept`, token);
}
export async function rejectFriendRequest(token: string, requestId: string) {
  return post<{ status: "REJECTED"; requestId: string }>(`/api/v1/social/requests/${encodeURIComponent(requestId)}/reject`, token);
}
export async function cancelFriendRequest(token: string, requestId: string) {
  await apiDelete(`/api/v1/social/requests/${encodeURIComponent(requestId)}`, token);
}
export async function removeFriend(token: string, userId: string) {
  await apiDelete(`/api/v1/social/friends/${encodeURIComponent(userId)}`, token);
}
export async function getFriends(token: string) {
  const d = await get<Page<{ friends: Array<{ friendshipId: string; user: SocialPerson; since: string }> }>>("/api/v1/social/friends?page=1&limit=50", token);
  return d.friends.map(x => x.user);
}
export async function getFriendRequests(token: string, direction: "incoming" | "outgoing") {
  const d = await get<Page<{ requests: Array<{ requestId: string; user: SocialPerson; createdAt: string }> }>>(`/api/v1/social/requests/${direction}?page=1&limit=50`, token);
  return d.requests.map(x => ({ ...x.user, requestId: x.requestId }));
}
export async function getRelationship(token: string, userId: string) {
  return get<{ status: RelationshipStatus; requestId: string | null }>(`/api/v1/social/users/${encodeURIComponent(userId)}/relationship`, token);
}
