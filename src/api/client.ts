import type { ApiErrorCode } from './types';

/** Error codes the client can produce on top of the contract ones. */
export type ClientErrorCode = ApiErrorCode | 'network_error' | 'unknown_error';

const STATUS_TO_CODE: Record<number, ApiErrorCode> = {
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
  422: 'validation_error',
  500: 'internal_error',
  502: 'gateway_error',
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: ClientErrorCode;

  constructor(status: number, code: ClientErrorCode, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}

/** Human-readable message for any thrown value (used by screens). */
export function errorMessage(e: unknown): string {
  if (isApiError(e)) return e.message;
  if (e instanceof Error) return e.message;
  return 'Something went wrong';
}

type QueryValue = string | number | boolean | undefined | null;

export interface RequestOptions {
  body?: unknown;
  query?: Record<string, QueryValue>;
  headers?: Record<string, string>;
  /** Skip the Authorization header (public / auth routes). */
  auth?: boolean;
}

export interface ApiClientConfig {
  baseUrl: string;
  getToken: () => string | null;
  /** Called on any 401 from an authenticated request (e.g. expired JWT). */
  onUnauthorized?: () => void;
  fetchImpl?: typeof fetch;
}

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface ApiClient {
  request<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<T>;
}

export function buildUrl(baseUrl: string, path: string, query?: Record<string, QueryValue>): string {
  const base = baseUrl.replace(/\/+$/, '');
  const suffix = path.startsWith('/') ? path : `/${path}`;
  const params = Object.entries(query ?? {})
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  return params.length ? `${base}${suffix}?${params.join('&')}` : `${base}${suffix}`;
}

async function parseError(res: Response): Promise<ApiError> {
  const fallbackCode: ClientErrorCode = STATUS_TO_CODE[res.status] ?? 'unknown_error';
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // Non-JSON body (proxy error page, empty body...) — fall back to status.
  }
  const err = (body as { error?: { code?: unknown; message?: unknown } } | null)?.error;
  const code = typeof err?.code === 'string' ? (err.code as ClientErrorCode) : fallbackCode;
  const message =
    typeof err?.message === 'string' && err.message.length > 0
      ? err.message
      : `Request failed with status ${res.status}`;
  return new ApiError(res.status, code, message);
}

export function createApiClient(config: ApiClientConfig): ApiClient {
  const doFetch = config.fetchImpl ?? ((...args: Parameters<typeof fetch>) => fetch(...args));

  return {
    async request<T>(method: HttpMethod, path: string, options: RequestOptions = {}): Promise<T> {
      const { body, query, headers = {}, auth = true } = options;
      const finalHeaders: Record<string, string> = { Accept: 'application/json', ...headers };
      if (body !== undefined) finalHeaders['Content-Type'] = 'application/json';

      const token = auth ? config.getToken() : null;
      if (token) finalHeaders.Authorization = `Bearer ${token}`;

      let res: Response;
      try {
        res = await doFetch(buildUrl(config.baseUrl, path, query), {
          method,
          headers: finalHeaders,
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });
      } catch (e) {
        throw new ApiError(
          0,
          'network_error',
          `Could not reach the API (${e instanceof Error ? e.message : 'network error'})`,
        );
      }

      if (!res.ok) {
        const error = await parseError(res);
        if (res.status === 401 && auth) config.onUnauthorized?.();
        throw error;
      }

      if (res.status === 204) return undefined as T;
      const text = await res.text();
      return (text ? JSON.parse(text) : undefined) as T;
    },
  };
}
