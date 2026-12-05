import { z } from "zod";

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const notificationIdParamsSchema = z.object({
  notificationId: z.string().uuid(),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
export type NotificationIdParams = z.infer<typeof notificationIdParamsSchema>;
