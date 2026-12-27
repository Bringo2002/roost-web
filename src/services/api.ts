export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public violations: Array<{ field: string; code?: string; message: string }> = []
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let _token: string | null = null;
let _refreshFn: (() => Promise<boolean>) | null = null;

export function setAuthToken(token: string | null): void {
  _token = token;
  if (token) {
    sessionStorage.setItem('roost_token', token);
  } else {
    sessionStorage.removeItem('roost_token');
  }
}

export function getAuthToken(): string | null {
  if (_token) return _token;
  _token = sessionStorage.getItem('roost_token');
  return _token;
}

export function setRefreshHandler(fn: () => Promise<boolean>): void {
  _refreshFn = fn;
}

function headers(body?: unknown): Record<string, string> {
  // For a file upload the browser sets the multipart content type itself.
  const h: Record<string, string> = body instanceof FormData ? {} : { 'Content-Type': 'application/json' };
  const token = getAuthToken();
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}

/**
 * The backend adds a `violations` list when a listing fails its publication
 * rules ({ field, code, message } each). Entries that don't have a field and
 * a message are skipped; every other error has none.
 */
function extractViolations(body: unknown): Array<{ field: string; code?: string; message: string }> {
  if (typeof body !== 'object' || body === null) return [];
  const raw = (body as Record<string, unknown>).violations;
  if (!Array.isArray(raw)) return [];
  return raw.flatMap(entry => {
    if (typeof entry !== 'object' || entry === null) return [];
    const { field, code, message } = entry as Record<string, unknown>;
    if (typeof field !== 'string' || typeof message !== 'string') return [];
    return [{ field, message, ...(typeof code === 'string' ? { code } : {}) }];
  });
}

function extractError(body: unknown, fallback: string): string {
  if (typeof body === 'object' && body !== null) {
    const obj = body as Record<string, unknown>;
    if (typeof obj.error === 'string' && obj.error.trim()) return obj.error;
    if (typeof obj.message === 'string' && obj.message.trim()) return obj.message;
  }
  return fallback;
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (response.ok) {
    if (response.status === 204) return undefined as T;
    const text = await response.text();
    if (!text) return undefined as T;
    return JSON.parse(text) as T;
  }

  if (response.status === 401 && _refreshFn) {
    const refreshed = await _refreshFn();
    if (refreshed) {
      throw new ApiError('TOKEN_REFRESHED', 401);
    }
  }

  let body: unknown;
  try { body = await response.json(); } catch { body = null; }

  const fallback = response.status === 403
    ? 'You do not have permission to perform this action.'
    : response.status === 429
    ? 'Too many requests. Please wait a moment and try again.'
    : `Request failed (${response.status})`;

  throw new ApiError(extractError(body, fallback), response.status, extractViolations(body));
}

const encode = (body: unknown): BodyInit => (body instanceof FormData ? body : JSON.stringify(body));

async function request<T>(method: string, endpoint: string, body?: unknown, timeoutMs = 15000): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const opts: RequestInit = {
      method,
      headers: headers(body),
      signal: controller.signal,
    };
    if (body !== undefined) opts.body = encode(body);

    const response = await fetch(endpoint, opts);
    return await handleResponse<T>(response);
  } catch (err) {
    if (err instanceof ApiError && err.message === 'TOKEN_REFRESHED') {
      const retryOpts: RequestInit = {
        method,
        headers: headers(body),
      };
      if (body !== undefined) retryOpts.body = encode(body);
      const response = await fetch(endpoint, retryOpts);
      return await handleResponse<T>(response);
    }
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Request timed out. Please try again.');
    }
    throw new ApiError('No internet connection or server unreachable.');
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  get: <T>(endpoint: string) => request<T>('GET', endpoint),
  post: <T>(endpoint: string, body?: unknown, timeoutMs?: number) => request<T>('POST', endpoint, body, timeoutMs),
  upload: <T>(endpoint: string, form: FormData) => request<T>('POST', endpoint, form, 60000),
  put: <T>(endpoint: string, body: unknown) => request<T>('PUT', endpoint, body),
  patch: <T>(endpoint: string, body: unknown) => request<T>('PATCH', endpoint, body),
  delete: <T>(endpoint: string) => request<T>('DELETE', endpoint),
};
