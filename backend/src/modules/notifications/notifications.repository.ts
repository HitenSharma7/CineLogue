import { Prisma } from "../../generated/prisma/client";
import { getPrismaClient } from "../../lib/prisma";

const notificationSelect = {
  id: true,
  type: true,
  entityId: true,
  createdAt: true,
  readAt: true,
  actor: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
} satisfies Prisma.NotificationSelect;

export const notificationsRepository = {
  async create(input: { recipientId: string; actorId: string; type: "FRIEND_REQUEST" | "FRIEND_REQUEST_ACCEPTED" | "REVIEW_LIKED"; entityId?: string | null; dedupeKey: string }) {
    if (input.recipientId === input.actorId) return null;
    try {
      return await getPrismaClient().notification.create({
        data: { ...input, entityId: input.entityId ?? null },
        select: { id: true },
      });
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return null;
      throw error;
    }
  },

  async list(userId: string, page: number, limit: number) {
    const db = getPrismaClient();
    const where = { recipientId: userId };
    const [items, total, unreadCount] = await Promise.all([
      db.notification.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
        select: notificationSelect,
      }),
      db.notification.count({ where }),
      db.notification.count({ where: { recipientId: userId, readAt: null } }),
    ]);
    return { items, total, unreadCount };
  },

  async markRead(userId: string, notificationId: string) {
    const db = getPrismaClient();
    const result = await db.notification.updateMany({
      where: { id: notificationId, recipientId: userId, readAt: null },
      data: { readAt: new Date() },
    });
    if (result.count === 1) return { count: 1, found: true };
    const existing = await db.notification.findFirst({
      where: { id: notificationId, recipientId: userId },
      select: { id: true },
    });
    return { count: 0, found: Boolean(existing) };
  },

  async markAllRead(userId: string) {
    return getPrismaClient().notification.updateMany({
      where: { recipientId: userId, readAt: null },
      data: { readAt: new Date() },
    });
  },

  unreadCount(userId: string) {
    return getPrismaClient().notification.count({ where: { recipientId: userId, readAt: null } });
  },
};
