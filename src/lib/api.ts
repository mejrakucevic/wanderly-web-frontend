/**
 * Small fetch wrapper for the Wanderly web backend. The access token (JWT) is kept in
 * localStorage so a reload keeps you signed in; a 401 signs you out everywhere.
 */
const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const TOKEN_KEY = 'wanderly.token';

export class ApiError extends Error {
  constructor(public status: number, message: string, public details: { field: string; message: string }[] = []) {
    super(message);
  }
  /** The message for one form field, if the server sent one. */
  field(name: string) {
    return this.details.find((detail) => detail.field === name)?.message;
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

type Options = { method?: string; body?: unknown; auth?: boolean; signal?: AbortSignal };

export async function api<T>(path: string, { method = 'GET', body, auth = true, signal }: Options = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = tokenStore.get();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${BASE}/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'AbortError') throw cause;
    throw new ApiError(0, 'Can’t reach the server. Check your connection and try again.');
  }

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && auth && token) onUnauthorized?.();
    const message = data?.details?.[0]
      ? `${data.details[0].field ? `${data.details[0].field}: ` : ''}${data.details[0].message}`
      : data?.error ?? `Request failed (${response.status}).`;
    throw new ApiError(response.status, message, data?.details ?? []);
  }
  return data as T;
}

export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong. Please try again.');

/** Downloads an authenticated file (e.g. the account export) by fetching it and saving the blob. */
export async function download(path: string, fallbackName: string) {
  const response = await fetch(`${BASE}/api${path}`, { headers: { Authorization: `Bearer ${tokenStore.get() ?? ''}` } });
  if (!response.ok) throw new ApiError(response.status, 'Download failed.');
  const name = /filename="?([^";]+)"?/.exec(response.headers.get('Content-Disposition') ?? '')?.[1] ?? fallbackName;
  const url = URL.createObjectURL(await response.blob());
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  URL.revokeObjectURL(url);
}

/** Signed file links from the API are relative ("/api/storage/…"); this makes them absolute. */
export const fileUrl = (url: string | null | undefined) => (url ? `${BASE}${url}` : null);

/** Uploads an image as the request body (e.g. to /storage/avatars) and returns the JSON answer. */
export async function uploadImage<T>(path: string, image: Blob): Promise<T> {
  const response = await fetch(`${BASE}/api${path}`, {
    method: 'POST',
    headers: { 'Content-Type': image.type, Authorization: `Bearer ${tokenStore.get() ?? ''}` },
    body: image,
  }).catch(() => { throw new ApiError(0, 'Can’t reach the server. Check your connection and try again.'); });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, data?.error ?? `Upload failed (${response.status}).`);
  return data as T;
}
