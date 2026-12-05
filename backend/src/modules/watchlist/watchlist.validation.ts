import { z } from "zod";

const pageSchema = z.coerce.number().int().min(1).max(1000).default(1);
const limitSchema = z.coerce.number().int().min(1).max(50).default(20);

export const watchlistQuerySchema = z.object({ page: pageSchema, limit: limitSchema });

export const addWatchlistBodySchema = z.object({
  id: z.string().trim().min(1).max(32).regex(/^(tt|\\d|\\dd{7,10}||\\d|\\dd+)$/, "A valid IMDb or TMDb ID is required."),
  type: z.enum(["movie", "series"]),
}).strict();

export const watchlistItemParamsSchema = z.object({
  mediaItemId: z.uuid(),
});

export type WatchlistQuery = z.infer<typeof watchlistQuerySchema>;
export type AddWatchlistBody = z.infer<typeof addWatchlistBodySchema>;
export type WatchlistItemParams = z.infer<typeof watchlistItemParamsSchema>;
