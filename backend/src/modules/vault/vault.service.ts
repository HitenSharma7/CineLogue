import { AppError } from "../../utils/AppError";
import { traktDetailsService } from "../../integrations/trakt/trakt.details";
import type { VaultCollection, VaultMediaType, VaultTitleResult } from "./vault.types";

/*
 * Database-free Vault content store.
 *
 * This is deliberately in-memory: edits disappear when the API process
 * restarts. It keeps the feature usable while the permanent content
 * management approach is being built.
 *
 * Collection membership is editorial. Trakt is used only to enrich the
 * Trakt IDs that an editor has placed in a collection.
 */

const collections: VaultCollection[] = [
  {
    id: "vault-forgotten-gems",
    slug: "forgotten-gems",
    title: "Forgotten Gems",
    subtitle: "Remarkable films and series that slipped beneath the radar.",
    curatorNote: "A handpicked collection of overlooked stories worth rediscovering.",
    artworkUrl: null,
    status: "published",
    titles: [],
  },
  {
    id: "vault-cult-classics",
    slug: "cult-classics",
    title: "Cult Classics",
    subtitle: "The films that found their audience and never let go.",
    curatorNote: "Distinctive works with a life far beyond their first release.",
    artworkUrl: null,
    status: "published",
    titles: [],
  },
  {
    id: "vault-psychological-mind-games",
    slug: "psychological-mind-games",
    title: "Psychological Mind Games",
    subtitle: "Unreliable memories, fractured realities and dangerous obsessions.",
    curatorNote: "Stories that keep working on your mind long after the credits.",
    artworkUrl: null,
    status: "published",
    titles: [],
  },
  {
    id: "vault-beyond-borders",
    slug: "beyond-borders",
    title: "Beyond Borders",
    subtitle: "Essential cinema from voices around the world.",
    curatorNote: "A passport to stories that cross languages, cultures and borders.",
    artworkUrl: null,
    status: "published",
    titles: [],
  },
  {
    id: "vault-hidden-asian-cinema",
    slug: "hidden-asian-cinema",
    title: "Hidden Asian Cinema",
    subtitle: "Extraordinary stories from across Asian cinema.",
    curatorNote: "A considered selection beyond the familiar mainstream.",
    artworkUrl: null,
    status: "published",
    titles: [],
  },
  {
    id: "vault-the-uncomfortable-truth",
    slug: "the-uncomfortable-truth",
    title: "The Uncomfortable Truth",
    subtitle: "Bold stories that confront difficult realities.",
    curatorNote: "Cinema that challenges, questions and refuses easy answers.",
    artworkUrl: null,
    status: "published",
    titles: [],
  },
  {
    id: "vault-masterpieces-of-animation",
    slug: "masterpieces-of-animation",
    title: "Masterpieces of Animation",
    subtitle: "Animation as ambitious, expressive and unforgettable cinema.",
    curatorNote: "Handpicked animated works made for every kind of cinephile.",
    artworkUrl: null,
    status: "published",
    titles: [],
  },
];

const DEFAULT_FEATURED_SLUG = "forgotten-gems";
let featuredCollectionSlug = DEFAULT_FEATURED_SLUG;

function findCollection(slug: string): VaultCollection {
  const collection = collections.find(
    (item) => item.slug === slug && item.status === "published",
  );

  if (!collection) {
    throw new AppError(404, "VAULT_COLLECTION_NOT_FOUND", "Vault collection not found.");
  }

  return collection;
}

function unwrap<T>(result: { found: boolean; response?: { data: T } }): T | null {
  return result.found && result.response ? result.response.data : null;
}

async function enrichTitle(
  title: VaultCollection["titles"][number],
): Promise<VaultTitleResult> {
  try {
    const result =
      title.type === "movie"
        ? await traktDetailsService.movie(String(title.traktId))
        : await traktDetailsService.show(String(title.traktId));

    const data = unwrap(result);

    if (!data || typeof data !== "object") {
      return {
        ...title,
        featured: Boolean(title.featured),
        status: "unavailable",
        data: null,
      };
    }

    return {
      ...title,
      featured: Boolean(title.featured),
      status: "ready",
      data: data as Record<string, unknown>,
    };
  } catch {
    return {
      ...title,
      featured: Boolean(title.featured),
      status: "unavailable",
      data: null,
    };
  }
}

export const vaultService = {
  listCollections() {
    return {
      featuredSlug: featuredCollectionSlug,
      collections: collections
        .filter((item) => item.status === "published")
        .map(({ titles, ...collection }) => ({
          ...collection,
          titleCount: titles.length,
          movieCount: titles.filter((title) => title.type === "movie").length,
          seriesCount: titles.filter((title) => title.type === "series").length,
        })),
    };
  },

  async getCollection(
    slug: string,
    options: { type?: VaultMediaType; offset?: number; limit?: number } = {},
  ) {
    const collection = findCollection(slug);
    const offset = Math.max(0, options.offset ?? 0);
    const limit = Math.min(25, Math.max(1, options.limit ?? 5));

    const filtered = collection.titles.filter(
      (title) => !options.type || title.type === options.type,
    );
    const page = filtered.slice(offset, offset + limit);
    const results = await Promise.all(page.map(enrichTitle));

    return {
      collection: {
        id: collection.id,
        slug: collection.slug,
        title: collection.title,
        subtitle: collection.subtitle,
        curatorNote: collection.curatorNote,
        artworkUrl: collection.artworkUrl,
        titleCount: filtered.length,
      },
      titles: results,
      pagination: {
        offset,
        limit,
        total: filtered.length,
        hasMore: offset + page.length < filtered.length,
      },
      failedTraktIds: results
        .filter((item) => item.status === "unavailable")
        .map((item) => item.traktId),
    };
  },

  async getTitle(slug: string, traktId: number, type: VaultMediaType) {
    const collection = findCollection(slug);
    const title = collection.titles.find(
      (item) => item.traktId === traktId && item.type === type,
    );

    if (!title) {
      throw new AppError(404, "VAULT_TITLE_NOT_FOUND", "Title not found in this collection.");
    }

    return enrichTitle(title);
  },
};
