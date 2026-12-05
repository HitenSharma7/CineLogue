import { apiDelete, apiGet, apiPost } from "./apiClient";

export type RelationshipStatus =
  | "NONE"
  | "FRIENDS"
  | "OUTGOING_PENDING"
  | "INCOMING_PENDING"
  | "REJECTED";

export type SocialPerson = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
};

export type SocialSearchResult = SocialPerson & {
  relationship: { status: RelationshipStatus; requestId: string | null };
};

type Envelope<T> = { success: boolean; data: T };
type Pagination = { page: number; limit: number; total: number; pages: number };

async function get<T>(path: string, token: string, signal?: AbortSignal): Promise<T> {
  const response = await apiGet(path, { token, signal }) as Envelope<T>;
  return response.data;
}

async function post<T>(path: string, token: string): Promise<T> {
  const response = await apiPost(path, {}, token) as Envelope<T>;
  return response.data;
}

export async function searchUsers(token: string, q: string, signal?: AbortSignal) {
  const data = await apiGet("/api/v1/social/users/search", {
    token,
    signal,
    query: { q, page: 1, limit: 20 },
  }) as Envelope<{ users: SocialSearchResult[]; pagination: Pagination }>;
  return data.data.users;
}

export async function sendFriendRequest(token: string, userId: string) {
  return post<{ status: RelationshipStatus; requestId: string }>(
    \`/api/v1/social/requests/\${encodeURIComponent(userId)}\`,
    token,
  );
}

export async function acceptFriendRequest(token: string, requestId: string) {
  return post<{ status: "ACCEPTED"; requestId: string }>(
    \`/api/v1/social/requests/\${encodeURIComponent(requestId)}/accept\`,
    token,
  );
}

export async function rejectFriendRequest(token: string, requestId: string) {
  return post<{ status: "REJECTED"; requestId: string }>(
    \`/api/v1/social/requests/\${encodeURIComponent(requestId)}/reject\`,
    token,
  );
}

export async function cancelFriendRequest(token: string, requestId: string) {
  await apiDelete(\`/api/v1/social/requests/\${encodeURIComponent(requestId)}\`, token);
}

export async function removeFriend(token: string, userId: string) {
  await apiDelete(\`/api/v1/social/friends/\${encodeURIComponent(userId)}\`, token);
}

export async function getFriends(token: string, page = 1, limit = 20) {
  const data = await apiGet("/api/v1/social/friends", {
    token,
    query: { page, limit },
  }) as Envelope<{ friends: Array<{ friendshipId: string; user: SocialPerson; since: string }>; pagination: Pagination }>;
  return data.data;
}

export async function getFriendRequests(token: string, direction: "incoming" | "outgoing", page = 1, limit = 20) {
  const data = await apiGet(\`/api/v1/social/requests/\${direction}\`, {
    token,
    query: { page, limit },
  }) as Envelope<{ requests: Array<{ requestId: string; user: SocialPerson; createdAt: string }>; pagination: Pagination }>;
  return data.data;
}

export async function getRelationship(token: string, userId: string) {
  return get<{ status: RelationshipStatus; requestId: string | null }>(
    \`/api/v1/social/users/\${encodeURIComponent(userId)}/relationship\`,
    token,
  );
}
