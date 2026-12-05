import type { RequestHandler } from "express";
import { getValidated } from "../../middleware/validate";
import { AppError } from "../../utils/AppError";
import { notificationsService } from "./notifications.service";
import type { NotificationIdParams, PaginationQuery } from "./notifications.validation";

function currentUserId(res: Parameters<RequestHandler>[1]) {
  const id = res.locals.authenticatedUserId;
  if (typeof id !== "string" || !id) throw new AppError(401, "UNAUTHORIZED", "Authentication is required.");
  return id;
}

export const listNotifications: RequestHandler = async (_req, res) => {
  const query = getValidated<PaginationQuery>(res, "query");
  res.json({ success: true, data: await notificationsService.list(currentUserId(res), query.page, query.limit) });
};

export const getUnreadCount: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: { unreadCount: await notificationsService.unreadCount(currentUserId(res)) } });
};

export const markNotificationRead: RequestHandler = async (_req, res) => {
  const { notificationId } = getValidated<NotificationIdParams>(res, "params");
  res.json({ success: true, data: await notificationsService.markRead(currentUserId(res), notificationId) });
};

export const markAllNotificationsRead: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: await notificationsService.markAllRead(currentUserId(res)) });
};
