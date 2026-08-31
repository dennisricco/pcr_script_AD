/**
 * PCR (Production Change Request) domain types.
 * Includes: Release grouping, Blob/file query attachment, Rate limit feedback.
 */

import type { JiraIssueMapped } from "@/types/jira-pcr.types";

// ─── Environment ──────────────────────────────────────────────────────────────

export type PcrEnvironment = "TEST_1" | "TEST_2" | "TEST_3" | "PRE_PROD" | "PROD";

export const PCR_ENV_ORDER: PcrEnvironment[] = ["TEST_1","TEST_2","TEST_3","PRE_PROD","PROD"];

export const PCR_ENV_LABELS: Record<PcrEnvironment, string> = {
  TEST_1: "Test 1", TEST_2: "Test 2", TEST_3: "Test 3",
  PRE_PROD: "Pre-Prod", PROD: "Production",
};

export const PCR_ENV_SHORT: Record<PcrEnvironment, string> = {
  TEST_1: "T1", TEST_2: "T2", TEST_3: "T3", PRE_PROD: "PP", PROD: "PROD",
};

export interface PcrEnvRecord {
  done: boolean;
  executedAt?: string;
  executedBy?: string;
  notes?: string;
}

// ─── Release ──────────────────────────────────────────────────────────────────

/**
 * Release group — a named bundle of PCRs that belong to the same release.
 * e.g. "R6.0", "R5.3". PCRs in a release can be executed together as a batch.
 *
 * BE responsibility: derive release tag from JIRA labels (e.g. "R6.0" label)
 *                    or allow manual assignment.
 * FE responsibility: display grouped view, provide "Run Entire Release" button.
 */
export interface PcrRelease {
  id:          string;
  releaseTag:  string;          // e.g. "R6.0"
  description: string;
  pcrCount:    number;
  doneCount:   number;          // PCRs with status "completed"
  targetDate?: string;          // ISO 8601
  createdAt:   string;
}

/** PCR list grouped by release tag — returned by GET /api/pcr/by-release */
export interface PcrReleaseGroup {
  release:   PcrRelease;
  pcrs:      PcrRecord[];
}

/** Payload to trigger bulk execution for all PCRs in a release */
export interface BulkRunReleaseRequest {
  releaseId:   string;
  environment: PcrEnvironment;
  approvalId:  string;          // must cover all PCR keys in release
}

/** Progress of a bulk release run */
export interface BulkRunProgress {
  releaseId:       string;
  releaseTag:      string;
  environment:     PcrEnvironment;
  totalPcrs:       number;
  completedPcrs:   number;
  failedPcrs:      number;
  currentPcrId?:   string;
  currentPcrTitle?: string;
  status:          "queued" | "running" | "completed" | "failed";
  startedAt:       string;
  finishedAt?:     string;
}

// ─── Blob / File Query Attachment ─────────────────────────────────────────────

/**
 * Type of data a PCR query operates on.
 * "sql" = plain SQL text (existing behaviour)
 * "blob_file" = query references an uploaded file (image, doc, binary)
 * "blob_inline" = small binary data inline (base64)
 */
export type PcrQueryType = "sql" | "blob_file" | "blob_inline";

/**
 * Metadata for a file attached to a PCR query.
 *
 * Source can be:
 *   "jira"   — file lives in JIRA attachment. BE downloads using JIRA_SERVICE_TOKEN
 *              at execution time. FE only stores metadata — never the file bytes.
 *   "manual" — user uploaded the file directly. BE stores in Oracle BLOB or FS.
 *
 * FE responsibility: display filename/size/type, show which source it came from.
 * BE responsibility: at execution time, fetch "jira" source files using service token.
 */
export interface PcrQueryAttachment {
  id:           string;
  filename:     string;
  mimeType:     string;
  sizeBytes:    number;
  uploadedAt:   string;
  uploadedBy:   string;

  /** Where the file comes from */
  source:       "jira" | "manual";

  // ── JIRA source ──────────────────────────────────────────────────────────
  /** JIRA attachment ID — e.g. "248130". BE uses this to fetch the file. */
  jiraAttachmentId?:  string;
  /**
   * Full JIRA content URL — e.g. "https://jira.../secure/attachment/248130/wondrx.png"
   * Stored for reference. BE fetches this with Authorization: Bearer <JIRA_SERVICE_TOKEN>.
   * NEVER fetched from the browser.
   */
  jiraContentUrl?:    string;

  // ── Manual upload source ──────────────────────────────────────────────────
  /** Storage reference for manually uploaded files (Oracle BLOB id or file path) */
  storageRef?:        string;

  /** Preview URL for images — only available for manual uploads (signed URL from BE) */
  previewUrl?:        string;
}

// ─── PCR Query (extended) ─────────────────────────────────────────────────────

export interface PcrQuery {
  id:          string;
  order:       number;
  description: string;
  queryType:   PcrQueryType;    // NEW — default "sql"
  sqlContent:  string;          // for type "sql" or "blob_inline" (template with placeholder)
  /** If queryType is "blob_file", the attachment metadata lives here */
  attachment?: PcrQueryAttachment;
  createdAt:   string;
}

// ─── PCR Record ───────────────────────────────────────────────────────────────

export type PcrStatus = "draft" | "in_progress" | "completed" | "on_hold";

export interface PcrRecord {
  id:             string;
  pcrNumber:      string;
  title:          string;
  description:    string;
  jiraTicketKey?: string;
  /** Release this PCR belongs to (optional — can be unassigned) */
  releaseId?:     string;
  releaseTag?:    string;        // e.g. "R6.0" — denormalized for display
  squadName?:     string;        // e.g. "Payment"
  status:         PcrStatus;
  jiraSnapshot?:  JiraIssueMapped;
  environments:   Record<PcrEnvironment, PcrEnvRecord>;
  queries:        PcrQuery[];
  createdBy:      string;
  createdAt:      string;
  updatedAt:      string;
  targetProdDate?: string;
}

// ─── Rate Limit (BE-driven) ───────────────────────────────────────────────────

/**
 * Response shape when JIRA API rate limit is hit.
 * BE returns this in the error body so FE can show countdown.
 *
 * BE responsibility: track calls/minute, return 429 with this body.
 * FE responsibility: show countdown timer, disable search until retryAfter.
 */
export interface JiraRateLimitError {
  code:        "JIRA_RATE_LIMIT";
  message:     string;
  retryAfter:  number;    // seconds until next allowed call
  callsMade:   number;    // calls in current window
  callsLimit:  number;    // max calls per window
  windowMs:    number;    // window size in ms
}

// ─── Create/Update payloads ───────────────────────────────────────────────────

export interface CreatePcrRequest {
  jiraSnapshot:  JiraIssueMapped;
  releaseId?:    string;
  environments:  Partial<Record<PcrEnvironment, { done: boolean; notes?: string }>>;
  queries: {
    order:       number;
    description: string;
    queryType:   PcrQueryType;
    sqlContent:  string;
    attachmentId?: string;    // if queryType === "blob_file", upload first then pass ID
  }[];
  targetProdDate?: string;
}

export interface PcrListResponse {
  data:     PcrRecord[];
  total:    number;
  page:     number;
  pageSize: number;
}

export function derivePcrStatus(envs: Record<PcrEnvironment, PcrEnvRecord>): PcrStatus {
  const done = Object.values(envs).filter((e) => e.done).length;
  if (done === 0) return "draft";
  if (done === PCR_ENV_ORDER.length) return "completed";
  return "in_progress";
}
