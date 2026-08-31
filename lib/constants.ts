/**
 * Global application constants.
 *
 * All environment-dependent values are read from Next.js public env vars
 * so they are available at build time in both Server and Client Components.
 * The NEXT_PUBLIC_ prefix is required for client-side exposure.
 */

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api";

/** Interval (ms) for polling upload/process status on the Upload Monitor page. */
export const UPLOAD_POLL_INTERVAL_MS = 3_000;

/** Interval (ms) for auto-refreshing the Execution Log table. */
export const EXECUTION_LOG_POLL_INTERVAL_MS = 5_000;

/** Default page size for paginated tables. */
export const DEFAULT_PAGE_SIZE = 20;

/** JIRA project key prefix used to format display labels. */
export const JIRA_PROJECT_KEY = "MAV";

/** HTTP request timeout in milliseconds. Enterprise ops can be slow. */
export const REQUEST_TIMEOUT_MS = 30_000;

/**
 * Interval (ms) for polling approval queue status.
 * Approvals are lower-urgency than job status, so a longer interval is fine.
 */
export const APPROVAL_POLL_INTERVAL_MS = 10_000;

/**
 * Script preview TTL in milliseconds (30 minutes).
 * Frontend warns the user when a preview is about to expire.
 */
export const SCRIPT_PREVIEW_TTL_MS = 30 * 60 * 1_000;

/** Minimum number of characters required in an approver's review note. */
export const MIN_REVIEW_NOTE_LENGTH = 10;
