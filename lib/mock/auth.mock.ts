/**
 * Mock authentication store.
 * In production: replace with real API calls to /api/auth/login, /register, etc.
 */

import type { SessionUser, UserRole } from "@/types/auth.types";
import { MOCK_USERS } from "@/lib/mock/settings.mock";

/** Simulated registered users (seeded from MOCK_USERS). */
export const MOCK_CREDENTIALS: { email: string; password: string; userId: string }[] = [
  { email: "goldy.widiyanto@ad.internal",  password: "password123", userId: "u-goldy" },
  { email: "a.pratama@ad.internal",        password: "password123", userId: "u-pratama" },
  { email: "pcrad-admin@ad.internal",      password: "admin123",    userId: "u-admin" },
  { email: "m.santoso@ad.internal",        password: "password123", userId: "u-santoso" },
  { email: "b.kurniawan@ad.internal",      password: "password123", userId: "u-budi" },
];

/** Session storage key */
export const SESSION_KEY = "pcrad-session";

export interface MockSession {
  userId: string;
  user: SessionUser;
  loggedInAt: string;
}

/**
 * Mock login — checks credentials against MOCK_CREDENTIALS.
 * Returns session user on success, null on failure.
 */
export function mockLogin(email: string, password: string): MockSession | null {
  const cred = MOCK_CREDENTIALS.find(
    (c) => c.email.toLowerCase() === email.toLowerCase() && c.password === password
  );
  if (!cred) return null;

  const user = MOCK_USERS.find((u) => u.id === cred.userId);
  if (!user || !user.isActive) return null;

  const session: MockSession = {
    userId: user.id,
    user: {
      id:          user.id,
      displayName: user.displayName,
      email:       user.email,
      role:        user.role,
    },
    loggedInAt: new Date().toISOString(),
  };

  // Persist to sessionStorage
  if (typeof window !== "undefined") {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
  return session;
}

/** Mock register — adds to in-memory list (resets on page refresh). */
export function mockRegister(
  displayName: string,
  email: string,
  _password: string,
  role: UserRole = "VIEWER"
): { success: boolean; error?: string } {
  const exists = MOCK_CREDENTIALS.some(
    (c) => c.email.toLowerCase() === email.toLowerCase()
  );
  if (exists) return { success: false, error: "An account with this email already exists." };

  // In mock mode we just return success — no persistent storage
  return { success: true };
}

/** Mock forgot password — always succeeds in mock mode. */
export function mockForgotPassword(email: string): { success: boolean; error?: string } {
  const exists = MOCK_CREDENTIALS.some(
    (c) => c.email.toLowerCase() === email.toLowerCase()
  );
  if (!exists) return { success: false, error: "No account found with this email address." };
  return { success: true };
}

/** Get current session from sessionStorage. */
export function getSession(): MockSession | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw) as MockSession; }
  catch { return null; }
}

/** Clear session (logout). */
export function clearSession(): void {
  if (typeof window !== "undefined") {
    sessionStorage.removeItem(SESSION_KEY);
  }
}
