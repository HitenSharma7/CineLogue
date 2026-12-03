import { apiGet } from "./apiClient";

export interface VaultCollectionSummary {
  id: string; slug: string; title: string; subtitle: string; curatorNote: string;
  artworkUrl: string | null; titleCount: number; movieCount: number; seriesCount: number;
}
interface VaultCollectionsResponse {
  success: boolean;
  data: { featuredSlug: string; collections: VaultCollectionSummary[] };
}
export async function getVaultCollections(): Promise<VaultCollectionsResponse["data"]> {
  const response = await apiGet("/api/v1/vault/collections");
  if (!response || typeof response !== "object") throw new Error("Invalid Vault response.");
  const body = response as VaultCollectionsResponse;
  if (!body.success || !body.data || !Array.isArray(body.data.collections)) throw new Error("The Vault is temporarily unavailable.");
  return body.data;
}

export type VaultMediaType = "movie" | "series";
export type VaultTitleResult = {
  traktId: number | null; title: string; year: number; type: VaultMediaType; position: number;
  featured: boolean; status: "ready" | "unavailable"; data: Record<string, unknown> | null;
};
export type VaultCollectionPage = {
  collection: { id: string; slug: string; title: string; subtitle: string; curatorNote: string; artworkUrl: string | null; titleCount: number };
  titles: VaultTitleResult[];
  pagination: { offset: number; limit: number; total: number; hasMore: boolean };
  failedTraktIds: number[];
};
export async function getVaultCollection(slug: string, options: { type?: VaultMediaType; offset?: number; limit?: number; signal?: AbortSignal } = {}): Promise<VaultCollectionPage> {
  const raw = await apiGet(`/api/v1/vault/collections/${encodeURIComponent(slug)}`, {
    query: { type: options.type, offset: options.offset ?? 0, limit: options.limit ?? 5 }, signal: options.signal,
  });
  const body = raw as { success?: boolean; data?: VaultCollectionPage };
  if (!body?.success || !body.data || !Array.isArray(body.data.titles)) throw new Error("The collection response was invalid.");
  return body.data;
}
export async function retryVaultTitle(slug: string, item: VaultTitleResult, signal?: AbortSignal): Promise<VaultTitleResult> {
  const path = item.traktId
    ? `/api/v1/vault/collections/${encodeURIComponent(slug)}/titles/${item.type}/${item.traktId}`
    : `/api/v1/vault/collections/${encodeURIComponent(slug)}/retry/${item.type}/${encodeURIComponent(item.title)}/${item.year}`;
  const raw = await apiGet(path, { signal });
  const body = raw as { success?: boolean; data?: VaultTitleResult };
  if (!body?.success || !body.data) throw new Error("Title retry failed.");
  return body.data;
}
