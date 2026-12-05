
import { ENV } from '@/config/env';

export type ApiErrorKind =
  | 'network'
  | 'timeout'
  | 'http'
  | 'invalid-response'
  | 'aborted';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;

  constructor(kind: ApiErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }

  get retryable(): boolean {
    return (
      this.kind === 'network' ||
      this.kind === 'timeout' ||
      (this.status !== undefined && this.status >= 500)
    );
  }
}

export function isAbort(e: unknown): boolean {
  return e instanceof ApiError && e.kind === 'aborted';
}

type Query = Record<string, string | number | undefined | null>;

type RequestOptions = {
  query?: Query;
  signal?: AbortSignal;
  token?: string;
  body?: unknown;
};

function buildUrl(path: string, query?: Query): string {
  const qs = new URLSearchParams();

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        qs.append(key, String(value));
      }
    }
  }

  const search = qs.toString();
  return `${ENV.apiBaseUrl}${path}${search ? `?${search}` : ''}`;
}

/** Extracts a human-readable message from a typical API error response. */
function messageFromBody(body: unknown): string | undefined {
  if (body && typeof body === 'object') {
    const object = body as Record<string, unknown>;

    if (typeof object.message === 'string') {
      return object.message;
    }

    if (object.error && typeof object.error === 'object') {
      const message = (object.error as Record<string, unknown>).message;

      if (typeof message === 'string') {
        return message;
      }
    }

    if (typeof object.error === 'string') {
      return object.error;
    }
  }

  return undefined;
}

async function apiRequest(
  method: 'GET' | 'PATCH',
  path: string,
  options: RequestOptions = {},
): Promise<unknown> {
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, ENV.requestTimeoutMs);

  const onExternalAbort = () => controller.abort();

  if (options.signal) {
    if (options.signal.aborted) {
      controller.abort();
    } else {
      options.signal.addEventListener('abort', onExternalAbort);
    }
  }

  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (options.token) {
      headers.Authorization = `Bearer ${options.token}`;
    }

    if (method === 'PATCH') {
      headers['Content-Type'] = 'application/json';
    }

    let response: Response;

    try {
      response = await fetch(buildUrl(path, options.query), {
        method,
        headers,
        signal: controller.signal,
        ...(method === 'PATCH'
          ? { body: JSON.stringify(options.body) }
          : {}),
      });
    } catch {
      if (timedOut) {
        throw new ApiError(
          'timeout',
          'The server took too long to respond.',
        );
      }

      if (controller.signal.aborted) {
        throw new ApiError('aborted', 'Request cancelled.');
      }

      throw new ApiError(
        'network',
        `Could not reach the server at ${ENV.apiBaseUrl}.`,
      );
    }

    let responseBody: unknown;

    try {
      responseBody = await response.json();
    } catch {
      if (response.ok) {
        throw new ApiError(
          'invalid-response',
          'The server returned a non-JSON response.',
          response.status,
        );
      }
    }

    if (!response.ok) {
      throw new ApiError(
        'http',
        messageFromBody(responseBody) ?? `Request failed (${response.status}).`,
        response.status,
      );
    }

    return responseBody;
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', onExternalAbort);
  }
}

/** Existing GET interface remains compatible with current callers. */
export async function apiGet(
  path: string,
  opts: RequestOptions = {},
): Promise<unknown> {
  return apiRequest('GET', path, opts);
}

/** Authenticated or unauthenticated JSON PATCH request. */
export async function apiPatch(
  path: string,
  opts: RequestOptions = {},
): Promise<unknown> {
  return apiRequest('PATCH', path, opts);
}
