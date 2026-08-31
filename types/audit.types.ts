/**
 * Audit Trail types.
 *
 * Every significant action in the system — from ticket selection through
 * Oracle DB commit — produces an immutable AuditEvent. The audit log is
 * append-only on the backend; the frontend only reads it.
 *
 * Each event carries enough context to reconstruct "who did what to which
 * ticket at what time and with what outcome" without joining other tables.
 */

/**
 * Exhaustive enum of all auditable actions.
 * Grouped by domain for readability.
 */
export type AuditAction =
  // Authentication
  | "AUTH_LOGIN"
  | "AUTH_LOGOUT"
  | "AUTH_TOKEN_EXPIRED"
  // Ticket operations
  | "TICKET_SELECTED"
  | "TICKET_DESELECTED"
  // Script lifecycle
  | "SCRIPT_PREVIEW_REQUESTED"
  | "SCRIPT_PREVIEW_GENERATED"
  | "SCRIPT_PREVIEW_REVIEWED"         // operator acknowledged content
  | "SCRIPT_PREVIEW_EXPIRED"
  // Approval workflow
  | "APPROVAL_SUBMITTED"
  | "APPROVAL_APPROVED"
  | "APPROVAL_REJECTED"
  | "APPROVAL_CANCELLED"
  | "APPROVAL_EXPIRED"
  // Pipeline execution
  | "PIPELINE_EXPORT_TRIGGERED"
  | "PIPELINE_SLICE_TRIGGERED"
  | "PIPELINE_EXECUTION_STARTED"
  | "PIPELINE_EXECUTION_COMPLETED"
  | "PIPELINE_EXECUTION_FAILED"
  | "PIPELINE_ROLLBACK_REQUESTED"
  // System
  | "SYSTEM_ERROR";

/**
 * Outcome classification for the event — makes it easy to filter
 * and highlight failures in the audit timeline.
 */
export type AuditOutcome = "SUCCESS" | "FAILURE" | "WARNING" | "INFO";

/** The actor who performed the action. */
export interface AuditActor {
  userId: string;
  displayName: string;
  role: string;          // role at the time of the action
  ipAddress?: string;    // optional, backend may include for destructive actions
}

/** A single immutable audit event record. */
export interface AuditEvent {
  id: string;
  action: AuditAction;
  outcome: AuditOutcome;
  actor: AuditActor;
  timestamp: string;     // ISO 8601 — server-generated, immutable
  /** Affected resource identifiers. */
  resourceType: "ticket" | "script" | "approval" | "execution" | "user" | "system";
  resourceId: string;    // e.g., "MAV-12345" or approval UUID
  /** Human-readable description of what happened. */
  description: string;
  /**
   * Arbitrary structured metadata relevant to the action.
   * e.g., { scriptHash, rowsAffected, rejectionReason }
   */
  metadata?: Record<string, unknown>;
  /** Correlation ID linking related events across a single pipeline run. */
  correlationId?: string;
}

/** Pipeline-level query log entry — tracks a ticket's journey through stages. */
export interface TicketPipelineLog {
  ticketKey: string;
  ticketSummary: string;
  /** Ordered list of audit events for this specific ticket, newest last. */
  events: AuditEvent[];
  /** Derived current stage from the latest event. */
  currentStage: AuditAction;
  /** ISO 8601 of the first event in the pipeline run. */
  startedAt: string;
  /** ISO 8601 of the final terminal event, if reached. */
  completedAt?: string;
}

/** Paginated response for the audit log list endpoint. */
export interface AuditListResponse {
  data: AuditEvent[];
  total: number;
  page: number;
  pageSize: number;
}

/** Filter params for the audit log query endpoint. */
export interface AuditQuery {
  page?: number;
  pageSize?: number;
  action?: AuditAction;
  outcome?: AuditOutcome;
  actorId?: string;
  resourceId?: string;
  correlationId?: string;
  dateFrom?: string;
  dateTo?: string;
}
