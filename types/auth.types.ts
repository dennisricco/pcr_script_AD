/**
 * Authentication & Role-Based Access Control types.
 *
 * Role hierarchy (ascending privilege):
 *   VIEWER < OPERATOR < APPROVER < ADMIN
 *
 * - VIEWER    : read-only access to dashboard and execution log
 * - OPERATOR  : can select tickets, generate script previews, and submit
 *               for approval — cannot approve their own requests
 * - APPROVER  : can review ApprovalRequests and grant or reject execution
 * - ADMIN     : full access including audit log and user management
 */

export type UserRole = "VIEWER" | "OPERATOR" | "APPROVER" | "ADMIN";

/** Ordered numeric weights used for privilege comparison. */
export const ROLE_WEIGHT: Record<UserRole, number> = {
  VIEWER:   0,
  OPERATOR: 1,
  APPROVER: 2,
  ADMIN:    3,
};

/** A minimal user profile attached to the active session. */
export interface SessionUser {
  id: string;
  displayName: string;
  email: string;
  role: UserRole;
  /** Avatar URL, optional — used in approval panels. */
  avatarUrl?: string;
}

/**
 * The session object returned by the auth layer (Server Component / middleware).
 * This is never exposed to Client Components directly — only serialised,
 * non-sensitive fragments are passed down as props.
 */
export interface Session {
  user: SessionUser;
  /** JWT or opaque token forwarded to backend API calls. */
  accessToken: string;
  /** ISO 8601 — used to detect expiry before a destructive operation. */
  expiresAt: string;
}

/**
 * A safe, serialisable subset of session data that can be passed
 * from Server Components to Client Components without exposing the token.
 */
export interface ClientSession {
  user: SessionUser;
  expiresAt: string;
}

/** Login request payload. */
export interface LoginRequest {
  username: string;
  password: string;
}

/** Login response from the backend auth endpoint. */
export interface LoginResponse {
  accessToken: string;
  expiresAt: string;
  user: SessionUser;
}
