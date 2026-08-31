/**
 * Mock JIRA rate limit state.
 *
 * BE responsibility:
 *   - Track calls per minute to JIRA API using in-memory counter or Redis
 *   - Cache JIRA search results for CACHE_TTL_MS (avoid duplicate calls)
 *   - Return 429 with JiraRateLimitError body when limit exceeded
 *
 * FE responsibility:
 *   - Show countdown timer when rate limit hit
 *   - Disable search input until retryAfter expires
 *   - Display cache freshness indicator ("Results cached 2 min ago")
 */

import type { JiraRateLimitError } from "@/types/pcr.types";

/** Simulated rate limit state for demo */
export const MOCK_RATE_LIMIT_ERROR: JiraRateLimitError = {
  code:       "JIRA_RATE_LIMIT",
  message:    "JIRA API rate limit reached. Search will be available again shortly.",
  retryAfter: 45,       // 45 seconds
  callsMade:  30,
  callsLimit: 30,
  windowMs:   60_000,   // 1 minute window
};

/** Mock cache metadata — shown in search UI */
export interface JiraSearchCacheInfo {
  cached:     boolean;
  cachedAt?:  string;    // ISO 8601
  ttlMs:      number;    // how long cache is valid
  expiresAt?: string;
}

export const MOCK_CACHE_INFO: JiraSearchCacheInfo = {
  cached:    true,
  cachedAt:  new Date(Date.now() - 2 * 60 * 1000).toISOString(),
  ttlMs:     5 * 60 * 1000,  // 5 min
  expiresAt: new Date(Date.now() + 3 * 60 * 1000).toISOString(),
};

/** Config that would live in system_config table on BE */
export const JIRA_API_CONFIG = {
  maxCallsPerMinute:  30,
  cacheTtlMs:         5 * 60_000,   // 5 minutes
  maxResultsPerCall:  50,           // JIRA maxResults param
  searchDebounceMs:   500,          // FE debounce before calling
};

/**
 * Simulate rate limit: triggered only when the query contains "limit"
 * (so you can demo it in dev by typing "limit" in the search box).
 * Returns null in all other cases — normal search behaviour.
 */
export function getMockRateLimit(query: string): JiraRateLimitError | null {
  if (query.toLowerCase().includes("limit")) {
    return MOCK_RATE_LIMIT_ERROR;
  }
  return null;
}

/**
 * Simulate cache info: returned alongside rate-limit to show stale results.
 * In real implementation, BE always returns cache metadata in response headers.
 */
export function getMockCacheInfo(query: string): JiraSearchCacheInfo | null {
  if (query.toLowerCase().includes("limit")) {
    return MOCK_CACHE_INFO;
  }
  return null;
}
