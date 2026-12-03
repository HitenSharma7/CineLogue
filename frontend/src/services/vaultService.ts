import { apiGet } from "./apiClient";

export interface VaultCollectionSummary {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  curatorNote: string;
  artworkUrl: string | null;
  titleCount: number;
  movieCount: number;
  seriesCount: number;
}

interface VaultCollectionsResponse {
  success: boolean;
  data: {
    featuredSlug: string;
    collections: VaultCollectionSummary[];
  };
}

export async function getVaultCollections(): Promise<VaultCollectionsResponse["data"]> {
  const response = await apiGet("/api/v1/vault/collections");
  if (!response || typeof response !== "object") {
    throw new Error("Invalid Vault response.");
  }

  const body = response as VaultCollectionsResponse;
  if (!body.success || !body.data || !Array.isArray(body.data.collections)) {
    throw new Error("The Vault is temporarily unavailable.");
  }

  return body.data;
}
