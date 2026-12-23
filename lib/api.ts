import type { ApiErrorBody, ErrorDetail } from './shared';

/** Mount point of the app, e.g. "/twc-portal" in production, "" in development. */
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** Full path for a page, for plain `window.location` moves (Next's router adds the base path itself). */
export const appPath = (path: string) => `${BASE_PATH}${path}`;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: ErrorDetail[] = [],
  ) {
    super(message);
  }
}

let refreshing: Promise<boolean> | null = null;

/** Many requests can hit an expired session at once; they share a single refresh. */
function refreshSession(): Promise<boolean> {
  refreshing ??= fetch(appPath('/api/v1/auth/refresh'), { method: 'POST' })
    .then((res) => res.ok)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

interface Options {
  method?: string;
  /** Sent as JSON, except FormData, which is sent as a file upload. */
  body?: unknown;
}

async function request(path: string, { method = 'GET', body }: Options): Promise<Response> {
  const isUpload = body instanceof FormData;
  const send = () =>
    fetch(appPath(`/api/v1${path}`), {
      method,
      headers: body === undefined || isUpload ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : isUpload ? body : JSON.stringify(body),
    });

  let res: Response;
  try {
    res = await send();
    // A wrong password on /auth/login is also a 401, but refreshing can't help there.
    if (res.status === 401 && path !== '/auth/login' && (await refreshSession())) res = await send();
  } catch {
    throw new ApiError(0, 'NETWORK', 'Cannot reach the server. Check your connection and try again.');
  }
  if (res.ok) return res;

  const error = (await res.json().catch(() => null)) as ApiErrorBody | null;
  throw new ApiError(
    res.status,
    error?.error?.code ?? 'ERROR',
    error?.error?.message ?? 'The server is not responding. Please try again shortly.',
    error?.error?.details,
  );
}

export async function api<T = void>(path: string, options: Options = {}): Promise<T> {
  const res = await request(path, options);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export async function download(path: string, fileName: string) {
  const url = URL.createObjectURL(await (await request(path, {})).blob());
  const link = Object.assign(document.createElement('a'), { href: url, download: fileName });
  link.click();
  URL.revokeObjectURL(url);
}
