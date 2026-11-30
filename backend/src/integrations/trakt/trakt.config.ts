import { env } from "../../config/env";

export const traktConfig = {
  baseUrl: env.TRAKT_BASE_URL,
  clientId: env.TRAKT_CLIENT_ID,
  timeoutMs: env.TRAKT_TIMEOUT_MS,
  apiVersion: "2",
} as const;
