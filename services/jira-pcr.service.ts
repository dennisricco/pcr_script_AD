/**
 * JIRA PCR Service
 *
 * Fetches JIRA issues of type "PCR" from the backend proxy.
 * The frontend NEVER calls the JIRA API directly — it goes through
 * the backend which holds the JIRA credentials server-side.
 *
 * ── Throttling strategy ──────────────────────────────────────────────────────
 * FE responsibilities (enforced here):
 *   - Minimum 3 chars before search fires (prevents excessive calls on first keystrokes)
 *   - maxResults capped at 20 for search (user can paginate if needed)
 *   - Only the fields we actually use are requested — BE passes this to JIRA
 *     to avoid getting 80+ null customfields per ticket
 *
 * BE responsibilities (documented here for the Express implementation):
 *   - In-memory cache: TTL 30 seconds per (query, maxResults) key
 *   - Rate limit: max 30 calls/minute to JIRA API (return 429 + JiraRateLimitError)
 *   - JIRA JQL: filter to issuetype = "PCR" always, don't let FE inject arbitrary JQL
 *   - fields= parameter: only fetch summary, status, priority, labels,
 *     description, attachment, issuelinks, assignee, reporter, creator,
 *     created, updated, duedate, project, issuetype (skip all customfield_*)
 *
 * Backend endpoint contract:
 *   GET /api/jira/pcr/search?q=MAV-137&maxResults=20&mode=jql
 *   → Returns JiraSearchResult { issues: JiraIssueRaw[], total, maxResults, startAt }
 *
 *   GET /api/jira/pcr/:issueKey
 *   → Returns single JiraIssueRaw (cached 30s)
 *
 *   GET /api/jira/pcr/:issueKey?fresh=true
 *   → Bypass cache, fetch directly from Jira API (used for polling)
 */

import { apiGet } from "@/lib/api-client";
import type { JiraIssueRaw, JiraSearchResult } from "@/types/jira-pcr.types";
import type { JiraIssueMapped } from "@/types/jira-pcr.types";
import { mapJiraIssueToPcr, mapJiraIssuesToPcr } from "@/lib/jira-pcr-mapper";

/** Minimum query length before hitting the backend. Prevents noise calls. */
export const JIRA_SEARCH_MIN_CHARS = 3;

/** Hard cap on results per search — prevents accidental large fetches. */
export const JIRA_SEARCH_MAX_RESULTS = 20;

/**
 * How often to poll Jira for changes when a ticket is selected in the form.
 * 60 seconds is a good balance: near-real-time without hammering Jira API.
 */
export const JIRA_POLL_INTERVAL_MS = 60 * 1000; // 60 seconds

/**
 * Searches JIRA for PCR-type issues via BE proxy.
 * Returns empty array if query is below minimum length — guard for callers.
 */
export async function searchJiraPcrIssues(
  query: string,
  maxResults = JIRA_SEARCH_MAX_RESULTS
): Promise<JiraIssueMapped[]> {
  const cleanQuery = query.trim();
  // Prevent searches with 1-2 chars, but allow empty string (which fetches latest)
  if (cleanQuery.length > 0 && cleanQuery.length < JIRA_SEARCH_MIN_CHARS) return [];
  
  const params = new URLSearchParams({
    q: cleanQuery,
    maxResults: String(Math.min(maxResults, JIRA_SEARCH_MAX_RESULTS)),
    mode: "jql",   // Gunakan JQL agar filter issuetype = "PCR" di backend berjalan
  });
  const result = await apiGet<JiraSearchResult>(`/jira/pcr/search?${params}`);
  return mapJiraIssuesToPcr(result.issues);
}

/**
 * Fetches a single JIRA PCR issue by key (e.g., "MAV-137687").
 * Returns the mapped clean version.
 *
 * @param fresh - When true, bypass backend cache and fetch directly from Jira.
 *                Use this for real-time polling to detect updates.
 */
export async function getJiraPcrIssue(issueKey: string, fresh = false): Promise<JiraIssueMapped> {
  const url = fresh
    ? `/jira/pcr/${encodeURIComponent(issueKey)}?fresh=true`
    : `/jira/pcr/${encodeURIComponent(issueKey)}`;
  const raw = await apiGet<JiraIssueRaw>(url);
  return mapJiraIssueToPcr(raw);
}
