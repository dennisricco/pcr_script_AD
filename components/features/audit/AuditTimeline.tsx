/**
 * AuditTimeline — vertical timeline of audit events for a single ticket.
 *
 * Renders each stage the ticket passed through in chronological order,
 * with actor information, outcome badge, and expandable metadata.
 * This is the "Query Log" view — the answer to "where is my query and
 * what happened at each step?"
 */

import type { AuditEvent, AuditOutcome } from "@/types/audit.types";
import { formatDateTime } from "@/lib/formatters";
import Badge from "@/components/ui/Badge";

const ACTION_LABELS: Record<string, string> = {
  TICKET_SELECTED:                "Ticket Selected",
  SCRIPT_PREVIEW_REQUESTED:       "Script Preview Requested",
  SCRIPT_PREVIEW_GENERATED:       "Script Preview Generated",
  SCRIPT_PREVIEW_REVIEWED:        "Script Reviewed by Operator",
  SCRIPT_PREVIEW_EXPIRED:         "Preview Expired",
  APPROVAL_SUBMITTED:             "Submitted for Approval",
  APPROVAL_APPROVED:              "Approval Granted",
  APPROVAL_REJECTED:              "Approval Rejected",
  APPROVAL_CANCELLED:             "Approval Cancelled",
  APPROVAL_EXPIRED:               "Approval Expired",
  PIPELINE_EXPORT_TRIGGERED:      "XLSX Export Triggered",
  PIPELINE_SLICE_TRIGGERED:       "Slice Description Triggered",
  PIPELINE_EXECUTION_STARTED:     "Execution Started → Oracle DB",
  PIPELINE_EXECUTION_COMPLETED:   "Committed to Oracle DB",
  PIPELINE_EXECUTION_FAILED:      "Execution Failed",
  PIPELINE_ROLLBACK_REQUESTED:    "Rollback Requested",
  AUTH_LOGIN:                     "User Login",
  AUTH_LOGOUT:                    "User Logout",
  SYSTEM_ERROR:                   "System Error",
};

const outcomeVariant: Record<AuditOutcome, "green" | "red" | "yellow" | "blue"> = {
  SUCCESS: "green",
  FAILURE: "red",
  WARNING: "yellow",
  INFO:    "blue",
};

const outcomeLineColor: Record<AuditOutcome, string> = {
  SUCCESS: "var(--cds-support-success)",
  FAILURE: "var(--cds-support-error)",
  WARNING: "var(--cds-support-warning)",
  INFO:    "var(--cds-interactive)",
};

interface AuditTimelineProps {
  events: AuditEvent[];
  emptyMessage?: string;
}

export default function AuditTimeline({
  events,
  emptyMessage = "No audit events recorded yet.",
}: AuditTimelineProps) {
  if (events.length === 0) {
    return (
      <div style={{ padding: "40px 16px", textAlign: "center" }}>
        <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)" }}>
          {emptyMessage}
        </p>
      </div>
    );
  }

  return (
    <ol
      role="list"
      style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 0 }}
    >
      {events.map((event, idx) => {
        const isLast = idx === events.length - 1;
        const label  = ACTION_LABELS[event.action] ?? event.action;
        const color  = outcomeLineColor[event.outcome];

        return (
          <li key={event.id} style={{ display: "flex", gap: 14, position: "relative" }}>
            {/* Timeline track */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0, width: 20 }}>
              {/* Dot */}
              <div style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: color,
                border: `2px solid ${color}`,
                flexShrink: 0,
                marginTop: 4,
              }} aria-hidden="true" />
              {/* Connector */}
              {!isLast && (
                <div style={{
                  width: 1,
                  flex: 1,
                  background: "var(--cds-border-subtle)",
                  marginTop: 4,
                  marginBottom: 4,
                  minHeight: 24,
                }} aria-hidden="true" />
              )}
            </div>

            {/* Event content */}
            <div style={{ flex: 1, paddingBottom: isLast ? 0 : 20 }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <p style={{ fontSize: 13, fontWeight: 500, color: "var(--cds-text-primary)", margin: 0 }}>
                    {label}
                  </p>
                  <Badge variant={outcomeVariant[event.outcome]}>
                    {event.outcome}
                  </Badge>
                </div>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)", whiteSpace: "nowrap", flexShrink: 0 }}>
                  {formatDateTime(event.timestamp)}
                </span>
              </div>

              {/* Actor */}
              <p style={{ fontSize: 12, color: "var(--cds-text-secondary)", margin: "3px 0 0", fontFamily: "var(--font-mono)" }}>
                <span style={{ color: "var(--cds-interactive)" }}>@{event.actor.displayName}</span>
                <span style={{ color: "var(--cds-text-muted)" }}> · {event.actor.role}</span>
                {event.actor.ipAddress && (
                  <span style={{ color: "var(--cds-text-placeholder)" }}> · {event.actor.ipAddress}</span>
                )}
              </p>

              {/* Description */}
              <p style={{ fontSize: 12, color: "var(--cds-text-secondary)", margin: "4px 0 0", lineHeight: 1.5 }}>
                {event.description}
              </p>

              {/* Metadata */}
              {event.metadata && Object.keys(event.metadata).length > 0 && (
                <div style={{
                  marginTop: 8,
                  padding: "8px 10px",
                  background: "var(--cds-layer-02)",
                  display: "flex", flexWrap: "wrap", gap: "4px 16px",
                }}>
                  {Object.entries(event.metadata).map(([k, v]) => (
                    <div key={k}>
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                        {k}:{" "}
                      </span>
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-secondary)" }}>
                        {String(v)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Correlation ID */}
              {event.correlationId && (
                <p style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--cds-text-placeholder)", marginTop: 4 }}>
                  corr: {event.correlationId}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
