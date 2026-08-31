/**
 * TypeScript interfaces for the Upload & Process Monitor domain.
 *
 * This module covers two distinct operations triggered through the frontend:
 * (1) the XLSX export to Google Apps Script, and (2) the slice-description
 * processing pipeline. Both operations are asynchronous on the backend, so
 * the frontend polls a status endpoint after triggering each job.
 */

/** Possible states of an asynchronous background job. */
export type JobStatus =
  | "idle"
  | "pending"
  | "running"
  | "completed"
  | "failed";

/** Payload for triggering an XLSX export to Apps Script. */
export interface ExportXlsxRequest {
  ticketKeys: string[];
  sheetName?: string;
  /** ApprovalRequest ID — required before backend will process the job. */
  approvalId: string;
}

/** Response returned immediately after triggering the export job. */
export interface ExportXlsxResponse {
  jobId: string;
  status: JobStatus;
  message: string;
  triggeredAt: string;
}

/** Payload for triggering the slice-description process. */
export interface SliceDescriptionRequest {
  ticketKeys: string[];
  /** ApprovalRequest ID — required before backend will process the job. */
  approvalId: string;
}

/** Response returned immediately after triggering the slice job. */
export interface SliceDescriptionResponse {
  jobId: string;
  status: JobStatus;
  message: string;
  triggeredAt: string;
}

/** Detailed status of an in-flight or completed job, returned by the polling endpoint. */
export interface JobStatusResponse {
  jobId: string;
  type: "export-xlsx" | "slice-description";
  status: JobStatus;
  progress?: number;
  message?: string;
  startedAt?: string;
  finishedAt?: string;
  errorDetail?: string;
  /** Correlation ID for linking to audit events. */
  correlationId?: string;
}
