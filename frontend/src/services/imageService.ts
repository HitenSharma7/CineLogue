import { ENV } from '@/config/env';

/**
 * Trakt artwork must be delivered by our API, not hotlinked by the app.
 * The backend validates the upstream host and serves a bounded cached copy.
 */
export function resolveImageUrl(value: string | null | undefined): string | null {
  const raw = value?.trim();
  if (!raw) return null;

  let proxyPath = raw;
  if (/^https:\/\//i.test(raw)) {
    try {
      const url = new URL(raw);
      if (
        url.hostname.toLowerCase().endsWith('.trakt.tv') &&
        url.pathname.startsWith('/images/')
      ) {
        proxyPath = `/api/v1/images/trakt?url=${encodeURIComponent(url.toString())}`;
      }
    } catch {
      return null;
    }
  }

  if (/^https?:\/\//i.test(proxyPath)) return proxyPath;
  return `${ENV.apiBaseUrl}${proxyPath.startsWith('/') ? '' : '/'}${proxyPath}`;
}
