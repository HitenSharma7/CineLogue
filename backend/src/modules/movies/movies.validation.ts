
import { z } from "zod";

const pageSchema = z.coerce
  .number()
  .int()
  .min(1)
  .max(100)
  .default(1);

const limitSchema = z.coerce
  .number()
  .int()
  .min(1)
  .max(100)
  .default(20);

const mediaTypeSchema = z.enum(["movie", "series"]);

const genreSlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Genre slug must contain lowercase letters, numbers, and hyphens",
  );

const numericTitleIdSchema = z
  .string()
  .regex(/^\d+$/, "TMDb ID must contain only digits")
  .refine(
    (value) =>
      Number.isSafeInteger(Number(value)) && Number(value) > 0,
    "TMDb ID must be a valid positive safe integer",
  );

const imdbTitleIdSchema = z
  .string()
  .regex(/^tt\d{7,10}$/, "ID must be a valid IMDb ID");

export const searchQuerySchema = z.object({
  q: z.string().trim().min(2).max(100),
  page: pageSchema,
  type: mediaTypeSchema.optional(),
});

export const titleIdParamsSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .pipe(z.union([imdbTitleIdSchema, numericTitleIdSchema])),
});

export const titleDetailsQuerySchema = z.object({
  type: mediaTypeSchema.optional(),
});

export const discoveryQuerySchema = z.object({
  type: mediaTypeSchema,
  page: pageSchema,
  limit: limitSchema,
  genre: genreSlugSchema.optional(),
  countries: z.string().trim().regex(/^[a-z]{2}$/i).optional(),
  languages: z.string().trim().regex(/^[a-z]{2}$/i).optional(),
});

export const hiddenGemsQuerySchema = z.object({
  type: z.enum(["movie", "series"]),
});

export const genreParamsSchema = z.object({
  slug: genreSlugSchema,
});

export const genreQuerySchema = z.object({
  type: z.enum(["all", "movie", "series"]).default("all"),
  page: pageSchema,
  limit: limitSchema,
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;
export type TitleIdParams = z.infer<typeof titleIdParamsSchema>;
export type TitleDetailsQuery = z.infer<typeof titleDetailsQuerySchema>;
export type DiscoveryQuery = z.infer<typeof discoveryQuerySchema>;

export type HiddenGemsQuery = z.infer<typeof hiddenGemsQuerySchema>;
export type GenreParams = z.infer<typeof genreParamsSchema>;
export type GenreQuery = z.infer<typeof genreQuerySchema>;
