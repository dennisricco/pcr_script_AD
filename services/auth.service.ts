/**
 * Authentication service.
 *
 * This module handles login, logout, and session retrieval.
 * All functions are designed to be called from Server Components or
 * Route Handlers — never directly from Client Components.
 *
 * The access token is handled server-side only and is never included
 * in the client JS bundle via NEXT_PUBLIC_ variables.
 */

import { apiPost } from "@/lib/api-client";
import type { LoginRequest, LoginResponse, SessionUser } from "@/types/auth.types";

/**
 * Exchanges username/password credentials for an access token.
 * On success, the caller (Route Handler) is responsible for storing
 * the token in an httpOnly cookie.
 */
export async function login(payload: LoginRequest): Promise<LoginResponse> {
  return apiPost<LoginResponse>("/auth/login", payload);
}

/**
 * Invalidates the current session on the backend.
 * The caller (Route Handler) must also clear the session cookie.
 */
export async function logout(): Promise<void> {
  return apiPost<void>("/auth/logout");
}

/**
 * Fetches the current user's profile from the backend using the
 * session token already present in the request context.
 * Returns null if the session is invalid or expired.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    return await apiPost<SessionUser>("/auth/me");
  } catch {
    return null;
  }
}
