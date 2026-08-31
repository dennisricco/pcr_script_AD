/**
 * Approval Workflow types.
 *
 * Hanya eksekusi ke PRE_PROD dan PROD yang memerlukan approval eksplisit
 * dari user dengan role APPROVER atau ADMIN.
 * Eksekusi ke TEST_1 / TEST_2 / TEST_3 tidak memerlukan approval — langsung
 * bisa dijalankan oleh OPERATOR.
 *
 * An operator cannot approve their own request — this is enforced both on
 * the frontend (UI gating) and on the backend.
 */

/** Current lifecycle state of an approval request. */
export type ApprovalStatus =
  | "PENDING"    // waiting for an approver to act
  | "APPROVED"   // approver granted execution permission
  | "REJECTED"   // approver denied — execution blocked
  | "EXPIRED"    // no action taken before TTL elapsed
  | "CANCELLED"; // operator withdrew the request

/** The decision recorded by the approver. */
export type ApprovalDecision = "APPROVE" | "REJECT";

/** Urgency level set by the operator when submitting a request. */
export type ApprovalPriority = "LOW" | "NORMAL" | "HIGH" | "CRITICAL";

/** A single approval request record. */
export interface ApprovalRequest {
  id: string;
  /** Foreign key linking to the script preview that was reviewed. */
  previewId: string;
  ticketKeys: string[];     // e.g., ["MAV-12345", "MAV-12312"]
  status: ApprovalStatus;
  priority: ApprovalPriority;
  /** The operator who submitted this request. */
  requestedBy: string;       // userId
  requestedByName: string;   // display name
  requestedAt: string;       // ISO 8601
  /** The approver who acted on this request (null if still pending). */
  reviewedBy?: string;       // userId
  reviewedByName?: string;   // display name
  reviewedAt?: string;       // ISO 8601
  /** Mandatory note from the approver explaining their decision. */
  reviewNote?: string;
  /** Context note from the operator — explains why execution is needed. */
  operatorNote: string;
  /** ISO 8601 deadline after which this request auto-expires. */
  expiresAt: string;
  /** scriptHash from the linked ScriptPreview — for tamper verification. */
  scriptHash: string;
}

/** Payload sent when an approver makes a decision. */
export interface ApprovalDecisionRequest {
  approvalId: string;
  decision: ApprovalDecision;
  /** Required regardless of decision — becomes part of audit trail. */
  note: string;
}

/** Payload sent by an operator when submitting for approval. */
export interface ApprovalSubmitRequest {
  previewId:    string;
  ticketKeys:   string[];
  operatorNote: string;
  priority:     ApprovalPriority;
  /** Hanya PRE_PROD atau PROD — TEST environment tidak memerlukan approval. */
  environment:  "PRE_PROD" | "PROD";
}

/** Paginated list response for the approval queue. */
export interface ApprovalListResponse {
  data: ApprovalRequest[];
  total: number;
  page: number;
  pageSize: number;
}

/** Query params for filtering the approval queue. */
export interface ApprovalQuery {
  page?: number;
  pageSize?: number;
  status?: ApprovalStatus;
  requestedBy?: string;
  ticketKey?: string;
}
