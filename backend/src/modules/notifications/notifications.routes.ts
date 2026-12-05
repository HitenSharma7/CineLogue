import { Router } from "express";
import { requireCineLogueUser } from "../../middleware/clerkAuth";
import { validate } from "../../middleware/validate";
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "./notifications.controller";
import { notificationIdParamsSchema, paginationQuerySchema } from "./notifications.validation";

const router = Router();
router.use(requireCineLogueUser);
router.get("/unread-count", getUnreadCount);
router.get("/", validate({ query: paginationQuerySchema }), listNotifications);
router.patch("/read-all", markAllNotificationsRead);
router.patch("/:notificationId/read", validate({ params: notificationIdParamsSchema }), markNotificationRead);

export default router;
