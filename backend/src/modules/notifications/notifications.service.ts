import { AppError } from "../../utils/AppError";
import { notificationsRepository } from "./notifications.repository";

export const notificationsService = {
  async list(userId: string, page: number, limit: number) {
    const result = await notificationsRepository.list(userId, page, limit);
    return {
      notifications: result.items.map((item) => ({
        ...item,
        createdAt: item.createdAt.toISOString(),
        readAt: item.readAt?.toISOString() ?? null,
        message: messageFor(item.type, item.actor.displayName),
      })),
      pagination: { page, limit, total: result.total, pages: Math.ceil(result.total / limit) },
      unreadCount: result.unreadCount,
    };
  },

  async markRead(userId: string, notificationId: string) {
    const result = await notificationsRepository.markRead(userId, notificationId);
    if (result.count !== 1) {
      const exists = await notificationsRepository.list(userId, 1, 1);
      void exists;
      throw new AppError(404, "NOTIFICATION_NOT_FOUND", "Notification not found.");
    }
    return { notificationId, read: true };
  },

  async markAllRead(userId: string) {
    const result = await notificationsRepository.markAllRead(userId);
    return { updated: result.count };
  },

  unreadCount(userId: string) {
    return notificationsRepository.unreadCount(userId);
  },
};

function messageFor(type: string, actorName: string): string {
  switch (type) {
    case "FRIEND_REQUEST": return `${actorName} sent you a friend request.`;
    case "FRIEND_REQUEST_ACCEPTED": return `${actorName} accepted your friend request.`;
    case "REVIEW_LIKED": return `${actorName} liked your review.`;
    default: return "You have a new notification.";
  }
}
