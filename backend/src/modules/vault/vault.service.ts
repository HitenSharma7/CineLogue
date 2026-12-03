import { AppError } from "../../utils/AppError";
import { traktDetailsService } from "../../integrations/trakt/trakt.details";
import { traktSearchService } from "../../integrations/trakt/trakt.search";
import { vaultCatalog } from "./vault.catalog";
import type { VaultCollection, VaultMediaType, VaultTitle, VaultTitleResult } from "./vault.types";

const collectionMeta = [
  { id: "vault-forgotten-gems", slug: "forgotten-gems", title: "Forgotten Gems", subtitle: "Remarkable films and series that slipped beneath the radar.", curatorNote: "A handpicked collection of overlooked stories worth rediscovering." },
  { id: "vault-cult-classics", slug: "cult-classics", title: "Cult Classics", subtitle: "The films that found their audience and never let go.", curatorNote: "Distinctive works with a life far beyond their first release." },
  { id: "vault-psychological-mind-games", slug: "psychological-mind-games", title: "Psychological Mind Games", subtitle: "Unreliable memories, fractured realities and dangerous obsessions.", curatorNote: "Stories that keep working on your mind long after the credits." },
  { id: "vault-beyond-borders", slug: "beyond-borders", title: "Beyond Borders", subtitle: "Essential cinema from voices around the world.", curatorNote: "A passport to stories that cross languages, cultures and borders." },
  { id: "vault-hidden-asian-cinema", slug: "hidden-asian-cinema", title: "Hidden Asian Cinema", subtitle: "Extraordinary stories from across Asian cinema.", curatorNote: "A considered selection beyond the familiar mainstream." },
  { id: "vault-the-uncomfortable-truth", slug: "the-uncomfortable-truth", title: "The Uncomfortable Truth", subtitle: "Bold stories that confront difficult realities.", curatorNote: "Cinema that challenges, questions and refuses easy answers." },
  { id: "vault-masterpieces-of-animation", slug: "masterpieces-of-animation", title: "Masterpieces of Animation", subtitle: "Animation as ambitious, expressive and unforgettable cinema.", curatorNote: "Handpicked animated works made for every kind of cinephile." },
] as const;

const collections: VaultCollection[] = collectionMeta.map((meta) => ({
  ...meta,
  artworkUrl: null,
  status: "published",
  titles: (vaultCatalog[meta.slug] ?? []).map((entry, index) => ({
    ...entry,
    position: index + 1,
    traktId: null,
  })),
}));

const DEFAULT_FEATURED_SLUG = "forgotten-gems";
let featuredCollectionSlug = DEFAULT_FEATURED_SLUG;

// This caches only resolved Trakt IDs in process memory, never provider metadata.
const resolvedIds = new Map<string, Promise<number | null>>();

function findCollection(slug: string): VaultCollection {
  const collection = collections.find((item) => item.slug === slug && item.status === "published");
  if (!collection) throw new AppError(404, "VAULT_COLLECTION_NOT_FOUND", "Vault collection not found.");
  return collection;
}

function cacheKey(title: Pick<VaultTitle, "title" | "year" | "type">): string {
  return `${title.type}:${title.title.toLocaleLowerCase()}:${title.year}`;
}

async function resolveTraktId(title: VaultTitle, force = false): Promise<number | null> {
  const key = cacheKey(title);
  if (force) resolvedIds.delete(key);
  const cached = resolvedIds.get(key);
  if (cached) return cached;

  const lookup = (async () => {
    try {
      const result = await traktSearchService.search({
        query: title.title,
        type: title.type === "movie" ? "movie" : "show",
        year: title.year,
        limit: 20,
      });
      const exact = result.items.find(({ item }) => {
        const candidate = item as { title?: string; year?: number | null; ids?: { trakt?: number } };
        return candidate.title?.trim().toLocaleLowerCase() === title.title.trim().toLocaleLowerCase()
          && candidate.year === title.year
          && Number.isSafeInteger(candidate.ids?.trakt)
          && Number(candidate.ids?.trakt) > 0;
      });
      return exact ? Number((exact.item as { ids: { trakt: number } }).ids.trakt) : null;
    } catch {
      return null;
    }
  })();

  resolvedIds.set(key, lookup);
  return lookup;
}

function unwrap<T>(result: { found: boolean; response?: { data: T } }): T | null {
  return result.found && result.response ? result.response.data : null;
}

async function enrichTitle(title: VaultTitle, retryResolution = false): Promise<VaultTitleResult> {
  const traktId = await resolveTraktId(title, retryResolution);
  if (traktId) title.traktId = traktId;
  if (!traktId) {
    return { traktId: null, title: title.title, year: title.year, type: title.type, position: title.position, featured: Boolean(title.featured), status: "unavailable", data: null };
  }

  try {
    const result = title.type === "movie"
      ? await traktDetailsService.movie(String(traktId))
      : await traktDetailsService.show(String(traktId));
    const data = unwrap(result);
    if (!data || typeof data !== "object") {
      return { traktId, title: title.title, year: title.year, type: title.type, position: title.position, featured: Boolean(title.featured), status: "unavailable", data: null };
    }
    return { traktId, title: title.title, year: title.year, type: title.type, position: title.position, featured: Boolean(title.featured), status: "ready", data: data as Record<string, unknown> };
  } catch {
    return { traktId, title: title.title, year: title.year, type: title.type, position: title.position, featured: Boolean(title.featured), status: "unavailable", data: null };
  }
}

export const vaultService = {
  listCollections() {
    return {
      featuredSlug: featuredCollectionSlug,
      collections: collections.filter((item) => item.status === "published").map(({ titles, ...collection }) => ({
        ...collection,
        titleCount: titles.length,
        movieCount: titles.filter((title) => title.type === "movie").length,
        seriesCount: titles.filter((title) => title.type === "series").length,
      })),
    };
  },

  async getCollection(slug: string, options: { type?: VaultMediaType; offset?: number; limit?: number } = {}) {
    const collection = findCollection(slug);
    const offset = Math.max(0, options.offset ?? 0);
    const limit = Math.min(25, Math.max(1, options.limit ?? 5));
    const filtered = collection.titles.filter((title) => !options.type || title.type === options.type);
    const page = filtered.slice(offset, offset + limit);
    const results: VaultTitleResult[] = [];
    // Keep provider traffic bounded; each entry performs a search and a details lookup.
    for (let index = 0; index < page.length; index += 3) {
      const batch = page.slice(index, index + 3);
      results.push(...await Promise.all(batch.map((title) => enrichTitle(title))));
    }

    return {
      collection: { id: collection.id, slug: collection.slug, title: collection.title, subtitle: collection.subtitle, curatorNote: collection.curatorNote, artworkUrl: collection.artworkUrl, titleCount: filtered.length },
      titles: results,
      pagination: { offset, limit, total: filtered.length, hasMore: offset + page.length < filtered.length },
      failedTraktIds: results.filter((item) => item.status === "unavailable" && item.traktId !== null).map((item) => item.traktId as number),
    };
  },

  async getTitle(slug: string, traktId: number, type: VaultMediaType) {
    const collection = findCollection(slug);
    const title = collection.titles.find((item) => item.traktId === traktId && item.type === type);
    if (!title) throw new AppError(404, "VAULT_TITLE_NOT_FOUND", "Title not found in this collection.");
    return enrichTitle(title);
  },

  async retryTitle(slug: string, titleName: string, year: number, type: VaultMediaType) {
    const collection = findCollection(slug);
    const title = collection.titles.find((item) => item.title === titleName && item.year === year && item.type === type);
    if (!title) throw new AppError(404, "VAULT_TITLE_NOT_FOUND", "Title not found in this collection.");
    return enrichTitle(title, true);
  },
};
