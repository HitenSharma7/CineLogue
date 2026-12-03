import { AppError } from "../../utils/AppError";

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_CACHE_BYTES = 80 * 1024 * 1024;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ALLOWED_CONTENT_TYPES = new Set([
  "image/webp",
  "image/jpeg",
  "image/png",
  "image/avif",
]);

type CacheEntry = {
  body: Buffer;
  contentType: string;
  expiresAt: number;
};

const imageCache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<CacheEntry>>();
let cacheBytes = 0;

function validateSource(rawUrl: string): URL {
  let url: URL;

  try {
    url = new URL(rawUrl);
  } catch {
    throw new AppError(400, "INVALID_IMAGE_URL", "A valid Trakt image URL is required.");
  }

  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    !url.hostname.toLowerCase().endsWith(".trakt.tv") ||
    !url.pathname.startsWith("/images/") ||
    url.search ||
    url.hash
  ) {
    throw new AppError(400, "INVALID_IMAGE_URL", "Only official Trakt image URLs are supported.");
  }

  return url;
}

function touch(key: string, entry: CacheEntry): void {
  imageCache.delete(key);
  imageCache.set(key, entry);
}

function evictExpired(now: number): void {
  for (const [key, entry] of imageCache) {
    if (entry.expiresAt <= now) {
      cacheBytes -= entry.body.byteLength;
      imageCache.delete(key);
    }
  }
}

function store(key: string, entry: CacheEntry): void {
  const existing = imageCache.get(key);
  if (existing) {
    cacheBytes -= existing.body.byteLength;
    imageCache.delete(key);
  }

  while (cacheBytes + entry.body.byteLength > MAX_CACHE_BYTES && imageCache.size > 0) {
    const oldestKey = imageCache.keys().next().value as string | undefined;
    if (!oldestKey) break;
    const oldest = imageCache.get(oldestKey);
    if (oldest) cacheBytes -= oldest.body.byteLength;
    imageCache.delete(oldestKey);
  }

  if (entry.body.byteLength <= MAX_CACHE_BYTES) {
    imageCache.set(key, entry);
    cacheBytes += entry.body.byteLength;
  }
}

async function fetchAndCache(key: string, url: URL): Promise<CacheEntry> {
  const response = await fetch(url, {
    method: "GET",
    redirect: "error",
    signal: AbortSignal.timeout(12_000),
    headers: { Accept: "image/avif,image/webp,image/png,image/jpeg" },
  });

  if (!response.ok) {
    throw new AppError(502, "IMAGE_PROVIDER_ERROR", "The image provider could not return this image.");
  }

  const contentType = (response.headers.get("content-type") ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();

  if (!ALLOWED_CONTENT_TYPES.has(contentType)) {
    throw new AppError(502, "INVALID_IMAGE_RESPONSE", "The image provider returned an unsupported image format.");
  }

  const contentLength = Number(response.headers.get("content-length") ?? 0);
  if (contentLength > MAX_IMAGE_BYTES) {
    throw new AppError(502, "IMAGE_TOO_LARGE", "The requested image is too large.");
  }

  const body = Buffer.from(await response.arrayBuffer());
  if (body.byteLength === 0 || body.byteLength > MAX_IMAGE_BYTES) {
    throw new AppError(502, "INVALID_IMAGE_RESPONSE", "The image provider returned an invalid image.");
  }

  const entry = {
    body,
    contentType,
    expiresAt: Date.now() + CACHE_TTL_MS,
  };

  store(key, entry);
  return entry;
}

export async function getCachedTraktImage(rawUrl: string): Promise<CacheEntry> {
  const url = validateSource(rawUrl);
  const key = url.toString();
  const now = Date.now();

  evictExpired(now);

  const cached = imageCache.get(key);
  if (cached) {
    touch(key, cached);
    return cached;
  }

  const pending = inFlight.get(key);
  if (pending) return pending;

  const request = fetchAndCache(key, url).finally(() => {
    inFlight.delete(key);
  });

  inFlight.set(key, request);
  return request;
}

/** Converts a Trakt CDN URL into our cache-backed API endpoint. */
export function toCachedTraktImageUrl(rawUrl: string): string {
  const url = validateSource(rawUrl);
  return `/api/v1/images/trakt?url=${encodeURIComponent(url.toString())}`;
}
