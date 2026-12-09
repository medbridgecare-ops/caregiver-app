import { env } from '@/lib/env';

/** Envelope every API response uses (api-backend/openapi.yaml, section 2A). */
export type ApiEnvelope<T> = {
  status: boolean;
  message: string;
  data: T;
  meta: Record<string, unknown> | null;
  errors?: Record<string, string[]> | null;
};

export class ApiError extends Error {
  constructor(
    readonly httpStatus: number,
    message: string,
    readonly errors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** The caregiver's token is no longer valid; the app returns to the access code screen. */
  get isUnauthenticated() {
    return this.httpStatus === 401;
  }
  get isRateLimited() {
    return this.httpStatus === 429;
  }
  /** No response at all: offline or the server is unreachable (NFR-16). */
  get isNetwork() {
    return this.httpStatus === 0;
  }
  firstError(key: string): string | undefined {
    return this.errors[key]?.[0];
  }
}

type Hooks = {
  getToken: () => string | null;
  onUnauthenticated: () => void;
};

let hooks: Hooks = { getToken: () => null, onUnauthenticated: () => {} };

/** The session store registers itself here, so the client does not import features. */
export function configureApi(next: Hooks) {
  hooks = next;
}

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  signal?: AbortSignal;
  /** Skip the token and the sign-out on 401 (access code check, login). */
  anonymous?: boolean;
};

export type ApiResult<T> = { data: T; meta: Record<string, unknown> | null; message: string };

export async function api<T = unknown>(path: string, options: Options = {}): Promise<ApiResult<T>> {
  const { method = 'GET', body, query, signal, anonymous = false } = options;
  const params = Object.entries(query ?? {})
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  const url = `${env.apiUrl}${path}${params ? `?${params}` : ''}`;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = anonymous ? null : hooks.getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (cause) {
    if (cause instanceof Error && cause.name === 'AbortError') throw cause;
    throw new ApiError(0, 'No connection. Check your internet and try again.');
  }

  let json: Partial<ApiEnvelope<T>> | null = null;
  try {
    json = (await response.json()) as Partial<ApiEnvelope<T>>;
  } catch {
    json = null;
  }

  if (!response.ok || json?.status === false) {
    if (response.status === 401 && !anonymous) hooks.onUnauthenticated();
    throw new ApiError(
      response.status,
      json?.message || 'Something went wrong. Try again.',
      json?.errors ?? {},
    );
  }

  return { data: json?.data as T, meta: json?.meta ?? null, message: json?.message ?? '' };
}
