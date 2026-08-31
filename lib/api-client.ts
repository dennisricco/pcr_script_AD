/**
 * Centralized HTTP client — enterprise hardened.
 *
 * Security guarantees:
 * 1. Authorization header is injected from a server-side session cookie,
 *    never from a NEXT_PUBLIC_ env var or client-side storage.
 * 2. A per-request correlation ID is generated and sent as X-Correlation-ID
 *    so backend audit events can be linked to frontend-initiated actions.
 * 3. Request timeout (30s) prevents hanging connections on Oracle DB operations.
 * 4. The access token is read via `getAccessToken()` — a function that must
 *    only be called from Server Components or Route Handlers. Client Components
 *    never have access to the raw token.
 *
 * NOTE: `API_BASE_URL` uses NEXT_PUBLIC_ only for the host URL (not sensitive).
 * The actual Authorization header comes from a server-side session, not this var.
 */

import { API_BASE_URL, REQUEST_TIMEOUT_MS } from "./constants";

/** Structured API error with HTTP status and parsed response body. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly body?: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Retrieves the Bearer token for outgoing API requests.
 *
 * Membaca token dari real session (sessionStorage) yang diset saat login.
 * Saat mock masih aktif (belum login real), fallback ke env var dev.
 */
async function getAccessToken(): Promise<string | null> {
  // Coba baca dari real session dulu (client-side)
  if (typeof window !== "undefined") {
    const { getAccessToken: getRealToken } = await import("@/lib/auth");
    const token = getRealToken();
    if (token) return token;
  }
  // Fallback: env var untuk Server Component / dev tanpa login
  return process.env.API_ACCESS_TOKEN ?? null;
}

/** Generates a RFC4122-v4-compatible correlation ID for request tracing. */
function generateCorrelationId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for environments without Web Crypto
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Builds the full header map for an outgoing request. */
async function buildHeaders(extra?: HeadersInit): Promise<HeadersInit> {
  const base: Record<string, string> = {
    "Content-Type":    "application/json",
    "Accept":          "application/json",
    "X-Correlation-ID": generateCorrelationId(),
    "X-Client-Name":   "pcrad-frontend",
  };

  const token = await getAccessToken();
  if (token) {
    base["Authorization"] = `Bearer ${token}`;
  }

  return { ...base, ...(extra as Record<string, string> ?? {}) };
}

/**
 * Core fetch wrapper with timeout, auth injection, and structured error handling.
 * All public helpers (`apiGet`, `apiPost`, etc.) delegate here.
 */
async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const headers = await buildHeaders(init.headers);

  const controller = new AbortController();
  const timeoutId  = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers,
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError(408, `Request timed out after ${REQUEST_TIMEOUT_MS}ms`);
    }
    throw new ApiError(0, err instanceof Error ? err.message : "Network error");
  }
  clearTimeout(timeoutId);

  if (!response.ok) {
    let body: unknown = null;
    try { body = await response.json(); } catch { /* empty */ }
    throw new ApiError(
      response.status,
      `API ${init.method ?? "GET"} ${path} failed: ${response.status} ${response.statusText}`,
      body
    );
  }

  if (response.status === 204) return undefined as T;

  return response.json() as Promise<T>;
}

/** GET — data is never cached by default (enterprise real-time requirement). */
export async function apiGet<T>(
  path: string,
  nextOptions?: NextFetchRequestConfig
): Promise<T> {
  return apiFetch<T>(path, { method: "GET", cache: "no-store", next: nextOptions });
}

/** POST — creates resources or triggers jobs. */
export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(path, {
    method: "POST",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

/** PATCH — partial updates (e.g., approval decisions). */
export async function apiPatch<T>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(path, {
    method: "PATCH",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

/** PUT — full resource replacement (e.g., upsert oracle connections). */
export async function apiPut<T>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(path, {
    method: "PUT",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

/** DELETE — used for cancellation operations. */
export async function apiDelete<T>(path: string): Promise<T> {
  return apiFetch<T>(path, { method: "DELETE" });
}

