/**
 * AuditEventTable — dense tabular view of audit events for the global log page.
 *
 * Complements AuditTimeline (which is per-ticket/vertical) with a scannable
 * table that supports sorting and filtering across all events.
 */

import type { AuditEvent, AuditOutcome } from "@/types/audit.types";
import Badge from "@/components/ui/Badge";
import { formatDateTime } from "@/lib/formatters";

const outcomeVariant: Record<AuditOutcome, "green" | "red" | "yellow" | "blue"> = {
  SUCCESS: "green",
  FAILURE: "red",
  WARNING: "yellow",
  INFO:    "blue",
};

interface AuditEventTableProps {
  events: AuditEvent[];
  total: number;
  page: number;
  pageSize: number;
}

const ACTION_LABELS: Record<string, string> = {
  TICKET_SELECTED:              "Ticket Selected",
  SCRIPT_PREVIEW_REQUESTED:     "Preview Requested",
  SCRIPT_PREVIEW_GENERATED:     "Preview Generated",
  SCRIPT_PREVIEW_REVIEWED:      "Script Reviewed",
  SCRIPT_PREVIEW_EXPIRED:       "Preview Expired",
  APPROVAL_SUBMITTED:           "Approval Submitted",
  APPROVAL_APPROVED:            "Approved",
  APPROVAL_REJECTED:            "Rejected",
  APPROVAL_CANCELLED:           "Cancelled",
  APPROVAL_EXPIRED:             "Approval Expired",
  PIPELINE_EXPORT_TRIGGERED:    "Export Triggered",
  PIPELINE_SLICE_TRIGGERED:     "Slice Triggered",
  PIPELINE_EXECUTION_STARTED:   "Execution Started",
  PIPELINE_EXECUTION_COMPLETED: "Committed to DB",
  PIPELINE_EXECUTION_FAILED:    "Execution Failed",
  PIPELINE_ROLLBACK_REQUESTED:  "Rollback Requested",
  AUTH_LOGIN:                   "Login",
  AUTH_LOGOUT:                  "Logout",
  AUTH_TOKEN_EXPIRED:           "Token Expired",
  SYSTEM_ERROR:                 "System Error",
};

export default function AuditEventTable({
  events, total, page, pageSize,
}: AuditEventTableProps) {
  if (events.length === 0) {
    return (
      <div style={{ padding: "48px 16px", textAlign: "center", border: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-01)" }}>
        <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)" }}>
          No audit events match the current filters.
        </p>
      </div>
    );
  }

  return (
    <div style={{ border: "1px solid var(--cds-border-subtle)", overflow: "hidden" }}>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "var(--cds-layer-02)", borderBottom: "1px solid var(--cds-border-strong)" }}>
              {["Timestamp", "Action", "Outcome", "Actor", "Role", "Resource", "Description", "Corr ID"].map((h) => (
                <th key={h} style={{
                  padding: "10px 14px", textAlign: "left",
                  fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600,
                  letterSpacing: "0.07em", textTransform: "uppercase",
                  color: "var(--cds-text-secondary)", whiteSpace: "nowrap",
                }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {events.map((event, i) => (
              <tr
                key={event.id}
                style={{
                  borderTop: i > 0 ? "1px solid var(--cds-border-subtle)" : undefined,
                  transition: "background var(--tr-fast)",
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-01)"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = ""; }}
              >
                {/* Timestamp */}
                <td style={{ padding: "10px 14px", whiteSpace: "nowrap" }}>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
                    {formatDateTime(event.timestamp)}
                  </span>
                </td>

                {/* Action */}
                <td style={{ padding: "10px 14px", whiteSpace: "nowrap" }}>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 500, color: "var(--cds-text-primary)" }}>
                    {ACTION_LABELS[event.action] ?? event.action}
                  </span>
                </td>

                {/* Outcome */}
                <td style={{ padding: "10px 14px" }}>
                  <Badge variant={outcomeVariant[event.outcome]}>
                    {event.outcome}
                  </Badge>
                </td>

                {/* Actor */}
                <td style={{ padding: "10px 14px" }}>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-interactive)" }}>
                    @{event.actor.displayName}
                  </span>
                </td>

                {/* Role */}
                <td style={{ padding: "10px 14px" }}>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
                    {event.actor.role}
                  </span>
                </td>

                {/* Resource */}
                <td style={{ padding: "10px 14px", whiteSpace: "nowrap" }}>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)" }}>
                    {event.resourceType}/{event.resourceId}
                  </span>
                </td>

                {/* Description */}
                <td style={{ padding: "10px 14px", maxWidth: 280 }}>
                  <span style={{
                    fontSize: 12, color: "var(--cds-text-secondary)",
                    overflow: "hidden", textOverflow: "ellipsis",
                    whiteSpace: "nowrap", display: "block",
                  }} title={event.description}>
                    {event.description}
                  </span>
                </td>

                {/* Correlation ID */}
                <td style={{ padding: "10px 14px" }}>
                  {event.correlationId ? (
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--cds-text-placeholder)" }}>
                      {event.correlationId.slice(0, 8)}…
                    </span>
                  ) : (
                    <span style={{ color: "var(--cds-text-placeholder)" }}>—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Table footer */}
      <div style={{
        padding: "10px 14px",
        borderTop: "1px solid var(--cds-border-subtle)",
        background: "var(--cds-layer-01)",
        fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)",
      }}>
        {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total} events
      </div>
    </div>
  );
}
