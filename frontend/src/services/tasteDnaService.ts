import { ApiError, apiGet, apiPatch } from './apiClient';

import type {
  ApiSuccessResponse,
  TasteDnaProfile,
  TasteDnaStats,
  UpdateTasteDnaPrivacyInput,
  UpdateTasteDnaPrivacyResult,
} from '@/type/tasteDna';

function unwrapData<T>(response: unknown, errorMessage: string): T {
  if (
    !response ||
    typeof response !== 'object' ||
    !('success' in response) ||
    response.success !== true ||
    !('data' in response) ||
    response.data === undefined ||
    response.data === null
  ) {
    throw new ApiError('invalid-response', errorMessage);
  }

  return (response as ApiSuccessResponse<T>).data;
}

export async function getMyTasteDna(
  token: string,
  signal?: AbortSignal,
): Promise<TasteDnaProfile> {
  const response = await apiGet('/api/v1/taste-dna/me', {
    token,
    signal,
  });

  return unwrapData<TasteDnaProfile>(
    response,
    'The server returned an invalid Taste DNA profile.',
  );
}

export async function getMyTasteDnaStats(
  token: string,
  signal?: AbortSignal,
): Promise<TasteDnaStats> {
  const response = await apiGet('/api/v1/taste-dna/me/stats', {
    token,
    signal,
  });

  return unwrapData<TasteDnaStats>(
    response,
    'The server returned invalid Taste DNA statistics.',
  );
}

export async function getUserTasteDna(
  username: string,
  token?: string,
  signal?: AbortSignal,
): Promise<TasteDnaProfile> {
  const response = await apiGet(
    `/api/v1/taste-dna/users/${encodeURIComponent(username.trim())}`,
    {
      token,
      signal,
    },
  );

  return unwrapData<TasteDnaProfile>(
    response,
    'The server returned an invalid public Taste DNA profile.',
  );
}

export async function updateTasteDnaPrivacy(
  token: string,
  input: UpdateTasteDnaPrivacyInput,
): Promise<UpdateTasteDnaPrivacyResult> {
  const response = await apiPatch(
    '/api/v1/taste-dna/me/privacy',
    {
      token,
      body: input,
    },
  );

  return unwrapData<UpdateTasteDnaPrivacyResult>(
    response,
    'The server returned an invalid privacy update response.',
  );
}