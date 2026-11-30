export type TraktQueryValue = string | number | boolean | undefined;
export type TraktQuery = Record<string, TraktQueryValue>;

export interface TraktApiResponse<T> {
  data: T;
  headers: Headers;
}

export type TraktGetResult<T> =
  | { found: true; response: TraktApiResponse<T> }
  | { found: false };
