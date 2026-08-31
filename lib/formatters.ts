/**
 * Pure formatting utilities used across the application.
 *
 * These functions are side-effect-free and have no external dependencies,
 * making them safe to import in both Server and Client Components.
 */

/**
 * Formats an ISO date string into a human-readable local date-time string.
 * Returns a dash when the value is null or undefined.
 */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleString("id-ID", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Formats an ISO date string to a short date only (no time component).
 */
export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("id-ID", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Capitalizes the first letter of a string and lowercases the rest.
 * Useful for displaying enum-like status values from the API.
 */
export function formatStatus(value: string | null | undefined): string {
  if (!value) return "—";
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

/**
 * Formats a JIRA issue key for consistent display (e.g., "mav-12345" → "MAV-12345").
 */
export function formatJiraKey(key: string): string {
  return key.toUpperCase();
}

/**
 * Truncates a string to a maximum length and appends an ellipsis if needed.
 */
export function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value;
  return value.slice(0, maxLength) + "…";
}
