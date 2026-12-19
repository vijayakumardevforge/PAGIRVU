const rawApiBaseUrl = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '/api/v1')
  .trim()
  .replace(/\/+$/, '');

export const API_BASE_URL =
  rawApiBaseUrl.startsWith('http') && !rawApiBaseUrl.endsWith('/api/v1')
    ? `${rawApiBaseUrl}/api/v1`
    : rawApiBaseUrl || '/api/v1';

const AUTH_SESSION_KEY = 'pagirvu_auth_session_v1';

export interface StoredAuthSession {
  accessToken: string;
  refreshToken: string;
  userId: string;
  email: string;
  role: string;
}

export function getAuthSession(): StoredAuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAuthSession>;
    if (parsed && parsed.accessToken && parsed.refreshToken) {
      return parsed as StoredAuthSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveAuthSession(session: StoredAuthSession): void {
  localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
}

export function clearAuthSession(): void {
  localStorage.removeItem(AUTH_SESSION_KEY);
}

export class ApiHttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
  }
}

interface BackendApiError {
  message?: string;
  fieldErrors?: Record<string, string> | null;
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as BackendApiError;
    if (data.fieldErrors && Object.keys(data.fieldErrors).length > 0) {
      const details = Object.entries(data.fieldErrors)
        .map(([field, msg]) => `${field}: ${msg}`)
        .join('; ');
      return data.message ? `${data.message} (${details})` : details;
    }
    if (data.message) return data.message;
  } catch {
    // Non-JSON error body
  }
  return `Request failed with status ${response.status}.`;
}

let refreshPromise: Promise<string | null> | null = null;

async function attemptTokenRefresh(failedAccessToken?: string): Promise<string | null> {
  const current = getAuthSession();
  if (
    failedAccessToken &&
    current?.accessToken &&
    current.accessToken !== failedAccessToken
  ) {
    return current.accessToken;
  }
  if (refreshPromise) return refreshPromise;
  if (!current?.refreshToken) return null;

  refreshPromise = (async () => {
    try {
      const latest = getAuthSession();
      if (
        failedAccessToken &&
        latest?.accessToken &&
        latest.accessToken !== failedAccessToken
      ) {
        return latest.accessToken;
      }
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: latest?.refreshToken ?? current.refreshToken }),
      });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          clearAuthSession();
        }
        return null;
      }
      const data = await res.json();
      saveAuthSession({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        userId: data.user.id,
        email: data.user.email,
        role: data.user.role,
      });
      return data.accessToken as string;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {},
): Promise<T> {
  const { skipAuth = false, headers: customHeaders, ...rest } = options;
  const headers = new Headers(customHeaders);
  if (!(rest.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const session = getAuthSession();
  if (!skipAuth && session?.accessToken) {
    headers.set('Authorization', `Bearer ${session.accessToken}`);
  }

  let res = await fetch(`${API_BASE_URL}${path}`, { ...rest, headers });

  if (
    res.status === 401 &&
    !skipAuth &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/refresh') &&
    session?.refreshToken
  ) {
    const newToken = await attemptTokenRefresh(session.accessToken);
    if (newToken) {
      headers.set('Authorization', `Bearer ${newToken}`);
      res = await fetch(`${API_BASE_URL}${path}`, { ...rest, headers });
    }
  }

  if (!res.ok) {
    const msg = await parseErrorMessage(res);
    throw new ApiHttpError(res.status, msg);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  if (!text) {
    return undefined as T;
  }
  return JSON.parse(text) as T;
}

async function fetchProtectedResponse(apiPathOrRelative: string): Promise<Response> {
  const normalizedPath = apiPathOrRelative.startsWith('/api/v1')
    ? apiPathOrRelative.slice('/api/v1'.length)
    : apiPathOrRelative;
  const session = getAuthSession();
  const headers = new Headers();
  if (session?.accessToken) {
    headers.set('Authorization', `Bearer ${session.accessToken}`);
  }
  let res = await fetch(`${API_BASE_URL}${normalizedPath}`, { headers });

  if (res.status === 401 && session?.refreshToken) {
    const newToken = await attemptTokenRefresh(session.accessToken);
    if (newToken) {
      headers.set('Authorization', `Bearer ${newToken}`);
      res = await fetch(`${API_BASE_URL}${normalizedPath}`, { headers });
    }
  }

  if (!res.ok) {
    const msg = await parseErrorMessage(res);
    throw new ApiHttpError(res.status, msg || 'Unable to load protected file preview.');
  }
  return res;
}

export async function fetchProtectedBlobUrl(
  apiPathOrRelative: string,
  fallbackContentType?: string,
): Promise<string> {
  const res = await fetchProtectedResponse(apiPathOrRelative);
  const rawBlob = await res.blob();
  const contentType = rawBlob.type || fallbackContentType || 'application/octet-stream';
  const typedBlob = rawBlob.type ? rawBlob : new Blob([rawBlob], { type: contentType });
  return URL.createObjectURL(typedBlob);
}

export async function fetchProtectedDataUrl(apiPathOrRelative: string): Promise<string> {
  const res = await fetchProtectedResponse(apiPathOrRelative);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Unable to read file stream.'));
    reader.readAsDataURL(blob);
  });
}
