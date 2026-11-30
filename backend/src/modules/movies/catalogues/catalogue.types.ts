import type {
  SearchResult,
  TitleIds,
  TitleSummary,
} from "../movies.types";

export type CatalogueMediaType = "movie" | "series";

export interface CatalogueGenre {
  name: string;
  slug: string;
}

export interface CatalogueTitle {
  ids: TitleIds;
  title: string;
  year: number | null;
  type: CatalogueMediaType;
  poster: string | null;
  score: number | null;
  plot: string | null;
  genres: CatalogueGenre[];
}

export interface CatalogueCheckpoint {
  query: string;
  type: CatalogueMediaType;
  nextPage: number | null;
  completed: boolean;
}

export interface CatalogueRepository {
  upsertTitleWithGenres(title: CatalogueTitle): Promise<void>;

  getCheckpoint(
    key: string,
  ): Promise<CatalogueCheckpoint | null>;

  saveCheckpoint(
    key: string,
    checkpoint: CatalogueCheckpoint,
  ): Promise<void>;
}

export interface CatalogueProvider {
  searchCandidates(input: {
    q: string;
    page: number;
    type: CatalogueMediaType;
  }): Promise<SearchResult>;
  fetchTitle(
    summary: TitleSummary,
    fallbackType: CatalogueMediaType,
  ): Promise<CatalogueTitle | null>;
}

export interface CatalogueSyncOptions {
  query: string;
  type: CatalogueMediaType;
  maxPagesPerRun: number;

  /** Minimum interval between outgoing provider request starts. */
  requestDelayMs: number;

  /** Maximum simultaneous title-detail requests. Defaults to 3. */
  concurrency?: number;

  /** Retries for transient provider errors. Defaults to 2. */
  maxRetries?: number;

  /** Initial exponential backoff delay. Defaults to 250ms. */
  retryBaseDelayMs?: number;
}

export interface CatalogueSyncResult {
  type: CatalogueMediaType;
  query: string;
  pagesProcessed: number;
  titlesDiscovered: number;
  titlesSaved: number;
  titlesSkipped: number;
  nextPage: number | null;
  completed: boolean;
}
