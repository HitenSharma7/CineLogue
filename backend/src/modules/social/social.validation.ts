import { z } from "zod";

const uuid = z.uuid();
const page = z.coerce.number().int().min(1).max(1000).default(1);
const limit = z.coerce.number().int().min(1).max(50).default(20);

export const userIdParamsSchema = z.object({ userId: uuid });
export const requestIdParamsSchema = z.object({ requestId: uuid });
export const searchQuerySchema = z.object({
  q: z.string().trim().min(2).max(40),
  page,
  limit,
});
export const paginationQuerySchema = z.object({ page, limit });

export type UserIdParams = z.infer<typeof userIdParamsSchema>;
export type RequestIdParams = z.infer<typeof requestIdParamsSchema>;
export type SearchQuery = z.infer<typeof searchQuerySchema>;
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
