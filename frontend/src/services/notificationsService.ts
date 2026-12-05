import { apiGet, apiPatch } from "@/services/apiClient";

export type NotificationType = "FRIEND_REQUEST" | "FRIEND_REQUEST_ACCEPTED" | "REVIEW_LIKED";
export type NotificationItem = {
  id: string;
  type: NotificationType;
  entityId: string | null;
  createdAt: string;
  readAt: string | null;
  message: string;
  actor: { id: string; username: string; displayName: string; avatarUrl: string | null };
};

type Envelope<T> = { success: boolean; data: T };
export type NotificationsPage = {
  notifications: NotificationItem[];
  pagination: { page: number; limit: number; total: number; pages: number };
  unreadCount: number;
};

export async function getNotifications(token: string, page = 1): Promise<NotificationsPage> {
  const response = await apiGet("/notifications", { token, query: { page, limit: 20 } }) as Envelope<NotificationsPage>;
  return response.data;
}

export async function getUnreadNotificationCount(token: string): Promise<number> {
  const response = await apiGet("/notifications/unread-count", { token }) as Envelope<{ unreadCount: number }>;
  return response.data.unreadCount;
}

export async function markNotificationRead(token: string, id: string): Promise<void> {
  await apiPatch("/notifications/" + encodeURIComponent(id) + "/read", {}, token);
}

export async function markAllNotificationsRead(token: string): Promise<number> {
  const response = await apiPatch("/notifications/read-all", {}, token) as Envelope<{ updated: number }>;
  return response.data.updated;
}
