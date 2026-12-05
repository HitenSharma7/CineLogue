import { z } from "zod";

const bioMax = 300;
const page = z.coerce.number().int().min(1).max(1000).default(1);
const limit = z.coerce.number().int().min(1).max(50).default(20);
const username = z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/).transform(v => v.toLowerCase());

const clerkAvatarUrl = z.string().url().max(2048).nullable().optional().refine((value) => {
  if (value == null) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "img.clerk.com" && !url.username && !url.password;
  } catch {
    return false;
  }
}, "Avatar must be a secure Clerk-hosted image URL.");

export const usernameParamsSchema = z.object({ username });
export const searchQuerySchema = z.object({ q: z.string().trim().min(2).max(40), page, limit });
export const paginationQuerySchema = z.object({ page, limit });
export const updateProfileSchema = z.object({
  username: username.optional(),
  displayName: z.string().trim().min(2).max(40).optional(),
  bio: z.string().trim().max(bioMax).nullable().optional(),
  avatarUrl: clerkAvatarUrl,
}).strict().refine(v => Object.keys(v).length > 0, "Provide at least one profile field.");

export type UsernameParams = z.infer<typeof usernameParamsSchema>;
export type SearchQuery = z.infer<typeof searchQuerySchema>;
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
