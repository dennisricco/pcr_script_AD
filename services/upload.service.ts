/**
 * Service layer for Upload & Process operations.
 *
 * This module covers two distinct pipeline triggers:
 * (1) Export to XLSX via Google Apps Script, and
 * (2) Slice-description processing.
 *
 * Both operations are fire-and-poll: the trigger endpoint returns a `jobId`
 * immediately, and the frontend polls `getJobStatus` until the job reaches
 * a terminal state (`completed` or `failed`).
 */

import { apiGet, apiPost } from "@/lib/api-client";
import type {
  ExportXlsxRequest,
  ExportXlsxResponse,
  SliceDescriptionRequest,
  SliceDescriptionResponse,
  JobStatusResponse,
} from "@/types/upload.types";

/**
 * Triggers an XLSX export job for the given ticket keys.
 * Returns immediately with a `jobId` to be used for polling.
 */
export async function triggerExportXlsx(
  payload: ExportXlsxRequest
): Promise<ExportXlsxResponse> {
  return apiPost<ExportXlsxResponse>("/export-xlsx", payload);
}

/**
 * Triggers a slice-description processing job for the given ticket keys.
 * Returns immediately with a `jobId` to be used for polling.
 */
export async function triggerSliceDescription(
  payload: SliceDescriptionRequest
): Promise<SliceDescriptionResponse> {
  return apiPost<SliceDescriptionResponse>("/slice-description", payload);
}

/**
 * Polls the status of a background job by its ID.
 * Should be called on a regular interval (see `UPLOAD_POLL_INTERVAL_MS`)
 * until `status` is `"completed"` or `"failed"`.
 */
export async function getJobStatus(jobId: string): Promise<JobStatusResponse> {
  return apiGet<JobStatusResponse>(`/jobs/${encodeURIComponent(jobId)}/status`);
}
