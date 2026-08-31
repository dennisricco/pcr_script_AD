/**
 * Script Preview & Version types.
 *
 * Before any query is executed against Oracle DB, the backend generates a
 * deterministic preview of the script derived from a JIRA ticket. The frontend
 * presents this preview to both the Operator (who reviews it) and the Approver
 * (who must see the exact same script content before granting approval).
 *
 * The `scriptHash` field ties the preview to the execution record, ensuring
 * the script that was previewed is identical to what gets executed.
 */

/** Lifecycle stages of a generated script preview. */
export type PreviewStatus =
  | "generating"   // backend is still building the script
  | "ready"        // script is ready for operator review
  | "reviewed"     // operator has acknowledged the content
  | "submitted"    // sent for approver review (approval request created)
  | "approved"     // approver granted execution permission
  | "rejected"     // approver rejected — requires a new preview cycle
  | "executed"     // backend has successfully committed to Oracle DB
  | "expired";     // preview TTL elapsed without action

/** A single generated script preview for one JIRA ticket. */
export interface ScriptPreview {
  id: string;
  ticketKey: string;        // e.g., "MAV-12345"
  ticketSummary: string;
  /** The actual SQL / PL-SQL content to be reviewed. Read-only on frontend. */
  scriptContent: string;
  /** SHA-256 hash of scriptContent — used for tamper detection. */
  scriptHash: string;
  status: PreviewStatus;
  generatedAt: string;      // ISO 8601
  generatedBy: string;      // userId of the operator who triggered generation
  expiresAt: string;        // ISO 8601 — preview TTL
  /** Line count, used to surface a warning for very large scripts. */
  lineCount: number;
  /** Estimated rows that will be affected, provided by backend dry-run. */
  estimatedRowsAffected?: number;
  /** Any backend warnings detected during dry-run (non-blocking). */
  warnings?: string[];
  /** Version number — increments if the script is regenerated for same ticket. */
  version: number;
}

/** Request to generate a new script preview for selected ticket keys. */
export interface ScriptPreviewRequest {
  ticketKeys: string[];
}

/** Response from the preview generation endpoint. */
export interface ScriptPreviewResponse {
  previews: ScriptPreview[];
  generatedAt: string;
}

/** Abbreviated preview record used in list views and approval panels. */
export interface ScriptPreviewSummary {
  id: string;
  ticketKey: string;
  ticketSummary: string;
  scriptHash: string;
  status: PreviewStatus;
  lineCount: number;
  estimatedRowsAffected?: number;
  generatedAt: string;
  version: number;
}
