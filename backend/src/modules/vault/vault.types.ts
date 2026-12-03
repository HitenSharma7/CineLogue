export type VaultMediaType = "movie" | "series";

export interface VaultTitle {
  traktId?: number | null;
  title: string;
  year: number;
  type: VaultMediaType;
  position: number;
  featured?: boolean;
}

export interface VaultCollection {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  curatorNote: string;
  artworkUrl: string | null;
  status: "published" | "draft" | "archived";
  titles: VaultTitle[];
}

export interface VaultTitleResult {
  traktId: number | null;
  title: string;
  year: number;
  type: VaultMediaType;
  position: number;
  featured: boolean;
  status: "ready" | "unavailable";
  data: Record<string, unknown> | null;
}
