/**
 * Script Preview service.
 *
 * Responsible for requesting and retrieving script previews — the generated
 * SQL/PL-SQL content that the operator must inspect before any execution
 * against Oracle DB is authorized. All functions are server-side safe.
 */

import { apiGet, apiPost, apiPatch } from "@/lib/api-client";
import type {
  ScriptPreview,
  ScriptPreviewRequest,
  ScriptPreviewResponse,
  ScriptPreviewSummary,
} from "@/types/script.types";

/**
 * Requests the backend to generate script previews for the given ticket keys.
 * The backend performs a dry-run and returns the full SQL content along with
 * estimated row counts and any warnings.
 *
 * This operation is expensive — do not call it more than once per ticket set.
 */
export async function generateScriptPreviews(
  payload: ScriptPreviewRequest
): Promise<ScriptPreviewResponse> {
  return apiPost<ScriptPreviewResponse>("/scripts/preview", payload);
}

/**
 * Fetches a previously generated script preview by its ID.
 * Used by the operator review panel and the approver detail page.
 */
export async function getScriptPreview(previewId: string): Promise<ScriptPreview> {
  return apiGet<ScriptPreview>(`/scripts/preview/${encodeURIComponent(previewId)}`);
}

/**
 * Fetches a summarised list of recent previews for a set of ticket keys.
 * Used to check whether a valid preview already exists before generating a new one.
 */
export async function getPreviewSummaries(
  ticketKeys: string[]
): Promise<ScriptPreviewSummary[]> {
  const params = new URLSearchParams();
  ticketKeys.forEach((k) => params.append("key", k));
  return apiGet<ScriptPreviewSummary[]>(`/scripts/preview/summaries?${params}`);
}

/**
 * Marks a preview as reviewed by the operator.
 * This is a mandatory step before an ApprovalRequest can be submitted.
 * The backend records the actor's identity from the Authorization header.
 */
export async function markPreviewReviewed(previewId: string): Promise<ScriptPreview> {
  return apiPatch<ScriptPreview>(`/scripts/preview/${encodeURIComponent(previewId)}/review`);
}
