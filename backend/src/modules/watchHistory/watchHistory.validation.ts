import { z } from "zod";

const pageSchema = z.coerce.number().int().min(1).max(1000).default(1);
const limitSchema = z.coerce.number().int().min(1).max(50).default(20);

export const watchHistoryQuerySchema = z.object({
  page: pageSchema,
  limit: limitSchema,
  type: z.enum(["movie", "series"]).optional(),
});

export const markWatchedBodySchema = z.object({
  id: z.string().trim().min(1).max(32).regex(/^(tt\\d{7,10}|\\d+)$/, "A valid IMDb or TMDb ID is required."),
  type: z.enum(["movie", "series"]),
}).strict();

export const watchHistoryItemParamsSchema = z.object({
  mediaItemId: z.uuid(),
});

export type WatchHistoryQuery = z.infer<typeof watchHistoryQuerySchema>;
export type MarkWatchedBody = z.infer<typeof markWatchedBodySchema>;
export type WatchHistoryItemParams = z.infer<typeof watchHistoryItemParamsSchema>;
