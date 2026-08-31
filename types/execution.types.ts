/**
 * TypeScript interfaces for the Execution Log domain.
 *
 * These types represent records that the backend has successfully written
 * to Oracle DB after completing the full automation pipeline. The frontend
 * renders this data in a read-only table on the Execution Log Monitor page.
 */

/** Final execution result status as stored in Oracle DB. */
export type ExecutionResult = "SUCCESS" | "PARTIAL" | "FAILED" | "SKIPPED";

/**
 * Named pipeline stages that a ticket traverses before Oracle DB commit.
 * Used by the frontend to render a stage tracker on the pipeline page.
 */
export type PipelineStage =
  | "TICKET_SELECTED"
  | "SCRIPT_GENERATED"
  | "PREVIEW_REVIEWED"
  | "APPROVAL_REQUESTED"
  | "APPROVAL_GRANTED"
  | "EXECUTION_STARTED"
  | "EXECUTION_COMPLETED"
  | "EXECUTION_FAILED";

/** A single execution log record as returned by `GET /api/execution-logs`. */
export interface ExecutionLog {
  id: number;
  ticketKey: string;
  ticketSummary: string;
  executionResult: ExecutionResult;
  exportedAt?: string;
  slicedAt?: string;
  committedToDbAt: string;
  rowsAffected?: number;
  appScriptJobId?: string;
  errorMessage?: string;
  /** Full error stack trace for admin investigation (may be null for non-admins). */
  errorDetail?: string;
  executedBy?: string;
  /** Links back to the ApprovalRequest that authorised this execution. */
  approvalId?: string;
  /** SHA-256 hash of the script that was executed — for tamper audit. */
  scriptHash?: string;
  /** Current stage in the pipeline — for the Query Log tracker. */
  currentStage?: PipelineStage;
}

/** Paginated wrapper for the execution log list endpoint. */
export interface ExecutionLogListResponse {
  data: ExecutionLog[];
  total: number;
  page: number;
  pageSize: number;
}

/** Query parameters accepted by `GET /api/execution-logs`. */
export interface ExecutionLogQuery {
  page?: number;
  pageSize?: number;
  result?: ExecutionResult;
  ticketKey?: string;
  dateFrom?: string; // ISO 8601
  dateTo?: string;   // ISO 8601
}
