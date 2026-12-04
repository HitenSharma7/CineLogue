import { z } from "zod";
import { AppError } from "../../utils/AppError";
import { toCachedTraktImageUrl } from "../images/trakt-image-cache";

import type {
  Credits,
  CrewMember,
  Pagination,
  SearchResult,
  TitleDetails,
  TitleIds,
  TitleSummary,
} from "./movies.types";

type RawRecord = Record<string, unknown>;

export interface RequestedIds {
  imdb?: string;
  tmdb?: number;
  trakt?: number;
  slug?: string;
  type?: "movie" | "show";
}

const imdbIdSchema = z.string().regex(/^tt\d{7,10}$/);

const requestedIdsSchema = z
  .object({
    imdb: imdbIdSchema.optional(),
    tmdb: z.number().int().positive().safe().optional(),
    trakt: z.number().int().positive().safe().optional(),
    slug: z.string().trim().min(1).max(100).optional(),
    type: z.enum(["movie", "show"]).optional(),
  })
  .refine(
    (ids) =>
      ids.imdb !== undefined ||
      ids.tmdb !== undefined ||
      ids.trakt !== undefined ||
      ids.slug !== undefined,
    { message: "At least one valid title ID is required." },
  );

const MAX_SEARCH_RESULTS = 500;
const MAX_TEXT_LENGTH = 10_000;
const MAX_CREDIT_ITEMS = 2_000;

function isRecord(value: unknown): value is RawRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function badResponse(reason: string): AppError {
  console.error(`[trakt] unexpected response shape: ${reason}`);

  return new AppError(
    502,
    "PROVIDER_BAD_RESPONSE",
    "The movie data service returned an unexpected response.",
  );
}

function toText(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();

  if (
    trimmed === "" ||
    trimmed.toLowerCase() === "n/a" ||
    trimmed.length > MAX_TEXT_LENGTH
  ) {
    return null;
  }

  return trimmed;
}

function toInt(value: unknown, min: number): number | null {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\d+$/.test(value.trim())
        ? Number(value.trim())
        : Number.NaN;

  return Number.isSafeInteger(parsed) && parsed >= min ? parsed : null;
}

function toYear(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") {
    return null;
  }

  const match = String(value).match(/^\d{4}$/);
  if (!match) return null;

  const year = Number(match[0]);

  return year >= 1888 && year <= 2100 ? year : null;
}

function toScore(value: unknown): number | null {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : Number.NaN;

  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 10
    ? parsed
    : null;
}

/**
 * Provider image URLs are treated as untrusted input.
 * Only HTTPS URLs with no embedded credentials are accepted.
 */
function toHttpsUrl(value: unknown): string | null {
  const text = toText(value);
  if (!text) return null;

  try {
    // Trakt returns image paths as host/path without a protocol.
    // Normalize those to HTTPS before validating.
    const normalizedText = text.startsWith("https://")
      ? text
      : text.startsWith("http://")
        ? text
        : text.startsWith("//")
          ? `https:${text}`
          : `https://${text}`;

    const url = new URL(normalizedText);

    if (
      url.protocol !== "https:" ||
      !url.hostname ||
      url.username !== "" ||
      url.password !== "" ||
      url.port !== ""
    ) {
      return null;
    }

    // Reject local and non-public hostname patterns.
    const hostname = url.hostname.toLowerCase();

    if (
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname === "127.0.0.1" ||
      hostname === "0.0.0.0" ||
      hostname === "::1" ||
      hostname.startsWith("10.") ||
      hostname.startsWith("192.168.") ||
      hostname.startsWith("172.16.") ||
      hostname.startsWith("172.17.") ||
      hostname.startsWith("172.18.") ||
      hostname.startsWith("172.19.") ||
      hostname.startsWith("172.20.") ||
      hostname.startsWith("172.21.") ||
      hostname.startsWith("172.22.") ||
      hostname.startsWith("172.23.") ||
      hostname.startsWith("172.24.") ||
      hostname.startsWith("172.25.") ||
      hostname.startsWith("172.26.") ||
      hostname.startsWith("172.27.") ||
      hostname.startsWith("172.28.") ||
      hostname.startsWith("172.29.") ||
      hostname.startsWith("172.30.") ||
      hostname.startsWith("172.31.")
    ) {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

function extractTrailer(value: unknown): string | null {
  const candidate = toHttpsUrl(value);
  if (!candidate) return null;

  try {
    const hostname = new URL(candidate).hostname.toLowerCase();
    const allowedHosts = new Set([
      "youtube.com",
      "www.youtube.com",
      "m.youtube.com",
      "youtu.be",
      "vimeo.com",
      "www.vimeo.com",
    ]);

    return allowedHosts.has(hostname) ? candidate : null;
  } catch {
    return null;
  }
}

function readIds(value: unknown): TitleIds {
  const ids = isRecord(value) ? value : {};

  const imdb = imdbIdSchema.safeParse(ids.imdb);

  return {
    imdb: imdb.success ? imdb.data : null,
    tmdb: toInt(ids.tmdb, 1),
    // Trakt has no mdblist ID. Preserve the existing frontend contract.
    mdblist: null,
  };
}

function hasAnyId(ids: TitleIds): boolean {
  return ids.imdb !== null || ids.tmdb !== null;
}

function toSummary(
  item: unknown,
  mediaType?: "movie" | "show",
  searchScore?: unknown,
): TitleSummary | null {
  if (!isRecord(item)) return null;

  const title = toText(item.title);
  const ids = readIds(item.ids);

  if (!title || !hasAnyId(ids)) return null;

  return {
    ids,
    title,
    year: toYear(item.year),
    type: mediaType ?? null,
    poster: extractPoster(item.images),
    score: toScore(searchScore),
  };
}

/**
 * Trakt extended images may be represented as arrays or objects.
 * We accept only validated HTTPS URLs and never construct image URLs.
 */
function extractImageValue(value: unknown): string | null {
  if (typeof value === "string") {
    return toHttpsUrl(value);
  }

  if (Array.isArray(value)) {
    for (const candidate of value) {
      const result = extractImageValue(candidate);
      if (result) return result;
    }

    return null;
  }

  if (isRecord(value)) {
    for (const key of ["full", "medium", "thumb", "url"]) {
      const result = extractImageValue(value[key]);
      if (result) return result;
    }
  }

  return null;
}

function toDeliveredImageUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.hostname.toLowerCase().endsWith(".trakt.tv") && url.pathname.startsWith("/images/")) {
      return toCachedTraktImageUrl(value);
    }
  } catch {
    return null;
  }
  return value;
}

function extractPoster(images: unknown): string | null {
  if (!isRecord(images)) return null;

  return (
    toDeliveredImageUrl(extractImageValue(images.poster)) ??
    toDeliveredImageUrl(extractImageValue(images.posters))
  );
}

function extractBackdrop(images: unknown): string | null {
  if (!isRecord(images)) return null;

  return (
    toDeliveredImageUrl(extractImageValue(images.fanart)) ??
    toDeliveredImageUrl(extractImageValue(images.background)) ??
    toDeliveredImageUrl(extractImageValue(images.backdrop))
  );
}

function toTextArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    const single = toText(value);
    return single ? [single] : [];
  }

  const result: string[] = [];
  const seen = new Set<string>();

  for (const item of value) {
    const text =
      typeof item === "string"
        ? toText(item)
        : isRecord(item)
          ? toText(item.name) ??
            toText(item.title) ??
            toText(item.original_name)
          : null;

    if (!text) continue;

    const normalized = text.toLowerCase();

    if (seen.has(normalized)) continue;

    seen.add(normalized);
    result.push(text);
  }

  return result;
}

function toRuntime(value: unknown): number | null {
  return toInt(value, 1);
}

function getSearchMedia(
  entry: unknown,
): { media: unknown; type: "movie" | "show"; score: unknown } | null {
  if (!isRecord(entry)) return null;

  const type = entry.type;

  if (type === "movie" && isRecord(entry.movie)) {
    return {
      media: entry.movie,
      type: "movie",
      score: entry.score,
    };
  }

  if (type === "show" && isRecord(entry.show)) {
    return {
      media: entry.show,
      type: "show",
      score: entry.score,
    };
  }

  // Support direct Trakt search endpoint entries as well.
  if (isRecord(entry.movie)) {
    return {
      media: entry.movie,
      type: "movie",
      score: entry.score,
    };
  }

  if (isRecord(entry.show)) {
    return {
      media: entry.show,
      type: "show",
      score: entry.score,
    };
  }

  return null;
}

function normalizeSearchItems(raw: unknown): unknown[] {
  if (Array.isArray(raw)) {
    return raw;
  }

  if (isRecord(raw) && Array.isArray(raw.items)) {
    return raw.items;
  }

  if (isRecord(raw) && Array.isArray(raw.results)) {
    return raw.results;
  }

  throw badResponse("search response has no valid result array");
}

function readPagination(raw: unknown, resultCount: number): Pagination {
  if (!isRecord(raw)) {
    return {
      page: 1,
      pages: 0,
      total: resultCount,
    };
  }

  const pagination = isRecord(raw.pagination) ? raw.pagination : raw;

  return {
    page: toInt(pagination.page, 1) ?? 1,
    pages:
      toInt(pagination.pageCount ?? pagination.pages, 0) ?? 0,
    total:
      toInt(pagination.itemCount ?? pagination.total, 0) ??
      resultCount,
  };
}

export function mapSearchResponse(raw: unknown): SearchResult {
  const rawItems = normalizeSearchItems(raw);

  if (rawItems.length > MAX_SEARCH_RESULTS) {
    throw badResponse("search result exceeds maximum allowed item count");
  }

  const results: TitleSummary[] = [];

  for (const entry of rawItems) {
    const normalized = getSearchMedia(entry);
    if (!normalized) continue;

    const summary = toSummary(
      normalized.media,
      normalized.type,
      normalized.score,
    );

    if (summary) results.push(summary);
  }

  if (rawItems.length > 0 && results.length === 0) {
    throw badResponse(
      "no Trakt search item had a title and usable IMDb/TMDB ID",
    );
  }

  const pagination = readPagination(raw, results.length);

  return {
    results,
    pagination,
  };
}

/**
 * Maps direct Trakt discovery items (trending/popular/anticipated)
 * into the existing CineLogue SearchResult contract.
 *
 * Pagination can be supplied by the service layer using Trakt response
 * headers. If omitted, a safe single-page fallback is used.
 */
export function mapDiscoveryResponse(
  raw: unknown,
  mediaType: "movie" | "show",
  pagination?: Pagination,
): SearchResult {
  if (!Array.isArray(raw)) {
    throw badResponse("discovery response is not an array");
  }

  if (raw.length > MAX_SEARCH_RESULTS) {
    throw badResponse("discovery response exceeds maximum allowed item count");
  }

  const results: TitleSummary[] = [];

  for (const item of raw) {
    const summary = toSummary(item, mediaType);
    if (summary) results.push(summary);
  }

  if (raw.length > 0 && results.length === 0) {
    throw badResponse(
      "no discovery item had a title and usable IMDb/TMDB ID",
    );
  }

  return {
    results,
    pagination: pagination ?? {
      page: 1,
      pages: 1,
      total: results.length,
    },
  };
}

export function mapDetailsResponse(
  raw: unknown,
  requested: RequestedIds,
  mediaType?: "movie" | "show",
): TitleDetails {
  const parsedRequested = requestedIdsSchema.safeParse(requested);

  if (!parsedRequested.success) {
    throw new AppError(
      400,
      "INVALID_REQUESTED_IDS",
      "The requested movie IDs are invalid.",
    );
  }

  if (!isRecord(raw)) {
    throw badResponse("title response is not an object");
  }

  const title = toText(raw.title);

  if (!title) {
    throw badResponse("title response has no title");
  }

  const fromProvider = readIds(raw.ids);

  const ids: TitleIds = {
    imdb: fromProvider.imdb ?? parsedRequested.data.imdb ?? null,
    tmdb: fromProvider.tmdb ?? parsedRequested.data.tmdb ?? null,
    mdblist: null,
  };

  const images = raw.images;

  return {
    ids,
    title,
    year: toYear(raw.year),
    type: mediaType ?? parsedRequested.data.type ?? null,
    poster: extractPoster(images),
    plot: toText(raw.overview),
    genres: toTextArray(raw.genres),
    runtime: toRuntime(raw.runtime),
    releaseDate: toText(raw.released) ?? toText(raw.aired),
    director: [],
    cast: [],
    credits: null,
    backdrop: extractBackdrop(images),
    rating: toScore(raw.rating),
    trailer: extractTrailer(raw.trailer),
  };
}

function extractPersonId(person: unknown): number | null {
  if (!isRecord(person)) return null;

  const ids = isRecord(person.ids) ? person.ids : {};

  return toInt(ids.tmdb, 1);
}

function extractPersonName(person: unknown): string | null {
  if (!isRecord(person)) return null;

  return toText(person.name);
}

function extractProfile(person: unknown): string | null {
  if (!isRecord(person)) return null;

  const images = isRecord(person.images) ? person.images : {};

  return (
    toDeliveredImageUrl(extractImageValue(images.headshot)) ??
    toDeliveredImageUrl(extractImageValue(images.profile)) ??
    toDeliveredImageUrl(extractImageValue(images.profiles))
  );
}

function toCrewMember(
  person: unknown,
  role: string | null,
): CrewMember | null {
  const name = extractPersonName(person);

  if (!name) return null;

  return {
    tmdb_id: extractPersonId(person),
    name,
    role,
    profile: extractProfile(person),
  };
}

function normalizeCreditsList(value: unknown): unknown[] {
  return Array.isArray(value) ? value.slice(0, MAX_CREDIT_ITEMS) : [];
}

function mapCast(value: unknown): CrewMember[] {
  return normalizeCreditsList(value).flatMap((entry): CrewMember[] => {
    if (!isRecord(entry)) return [];

    const person = entry.person;
    const characters = toTextArray(entry.characters);
    const role =
      characters.length > 0
        ? characters.join(", ")
        : toText(entry.character) ?? "Actor";

    const member = toCrewMember(person, role);

    return member ? [member] : [];
  });
}

function mapCrewDepartment(
  value: unknown,
  desiredRoles: string[],
): CrewMember[] {
  if (!isRecord(value)) return [];

  const result: CrewMember[] = [];
  const strictRoleFilter = desiredRoles.length > 0;
  const normalizedDesiredRoles = new Set(
    desiredRoles.map((role) => role.trim().toLowerCase()),
  );

  for (const [department, members] of Object.entries(value)) {
    if (!Array.isArray(members)) continue;

    for (const entry of normalizeCreditsList(members)) {
      if (!isRecord(entry)) continue;

      const person = entry.person;
      const jobs = toTextArray(entry.jobs);
      const matchedJob = jobs.find((job) =>
        normalizedDesiredRoles.has(job.trim().toLowerCase()),
      );

      // For director/writer lists, never fall back to an unrelated job.
      // For the all-crew pass (desiredRoles=[]), retain the first job or
      // department label so crew_count can still include all crew entries.
      if (strictRoleFilter && !matchedJob) continue;

      const role = matchedJob ?? jobs[0] ?? department;
      const member = toCrewMember(person, role);

      if (member) result.push(member);
    }
  }

  return result;
}

function dedupeCrew(members: CrewMember[]): CrewMember[] {
  const seen = new Set<string>();

  return members.filter((member) => {
    const key =
      member.tmdb_id !== null
        ? `tmdb:${member.tmdb_id}`
        : `name:${member.name.toLowerCase()}`;

    if (seen.has(key)) return false;

    seen.add(key);
    return true;
  });
}

function mapCount(value: number): number {
  return Math.max(0, Math.min(value, MAX_CREDIT_ITEMS));
}

export function mapCreditsResponse(raw: unknown): Credits {
  if (!isRecord(raw)) {
    throw badResponse("credits response is not an object");
  }

  const cast = mapCast(raw.cast);
  const crew = isRecord(raw.crew) ? raw.crew : {};

  const directors = dedupeCrew(
    mapCrewDepartment(crew, ["Director"]),
  );

  const writers = dedupeCrew(
    mapCrewDepartment(crew, [
      "Writer",
      "Screenplay",
      "Story",
      "Teleplay",
    ]),
  );

  const allCrew = dedupeCrew(
    mapCrewDepartment(crew, []),
  );

  const guests = cast.filter((member) =>
    member.role?.toLowerCase().includes("guest"),
  );

  const counts = {
    cast_count: mapCount(cast.length),
    crew_count: mapCount(allCrew.length),
    guest_count: mapCount(guests.length),
    total_count: mapCount(cast.length + allCrew.length),
    writer_count: mapCount(writers.length),
    director_count: mapCount(directors.length),
  };

  return {
    directors,
    writers,
    actors: cast.filter(
      (member) => !member.role?.toLowerCase().includes("guest"),
    ),
    guests,
    counts,
  };
}
/**
 * Combines separately fetched Trakt title details and people/credits
 * responses while preserving the legacy director/cast fields.
 */
export function mapTitleDetailsWithCredits(
  detailsRaw: unknown,
  creditsRaw: unknown,
  requested: RequestedIds,
  mediaType: "movie" | "show",
): TitleDetails {
  const details = mapDetailsResponse(detailsRaw, requested, mediaType);
  const credits = mapCreditsResponse(creditsRaw);

  return {
    ...details,
    director: credits.directors.map((member) => member.name),
    cast: credits.actors.map((member) => member.name),
    credits,
  };
}
