/**
 * DashboardRecentActivity — last 5 audit events across all PCRs.
 */

import type { AuditEvent } from "@/types/audit.types";
import { formatDateTime } from "@/lib/formatters";

const ACTION_SHORT: Record<string, string> = {
  APPROVAL_APPROVED:              "Approved",
  APPROVAL_REJECTED:              "Rejected",
  APPROVAL_SUBMITTED:             "Submitted for approval",
  PIPELINE_EXECUTION_COMPLETED:   "Executed to DB",
  PIPELINE_EXECUTION_FAILED:      "Execution failed",
  PIPELINE_EXECUTION_STARTED:     "Execution started",
  TICKET_SELECTED:                "PCR added",
  SCRIPT_PREVIEW_REVIEWED:        "Script reviewed",
};

const OUTCOME_DOT: Record<string, string> = {
  SUCCESS: "var(--cds-support-success)",
  FAILURE: "var(--cds-support-error)",
  WARNING: "var(--cds-support-warning)",
  INFO:    "var(--cds-interactive)",
};

export default function DashboardRecentActivity({ events }: { events: AuditEvent[] }) {
  return (
    <ol style={{ listStyle: "none", padding: 0, margin: 0 }}>
      {events.map((event, i) => (
        <li
          key={event.id}
          style={{
            display: "flex", gap: 12, alignItems: "flex-start",
            padding: "10px 16px",
            borderTop: i > 0 ? "1px solid var(--cds-border-subtle)" : undefined,
          }}
        >
          {/* Outcome dot */}
          <div
            style={{
              width: 8, height: 8,
              borderRadius: "50%",
              background: OUTCOME_DOT[event.outcome] ?? "var(--cds-border-strong)",
              flexShrink: 0,
              marginTop: 4,
            }}
            aria-hidden="true"
          />

          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Action + resource */}
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12, fontWeight: 500, color: "var(--cds-text-primary)" }}>
                {ACTION_SHORT[event.action] ?? event.action}
              </span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-interactive)" }}>
                {event.resourceId}
              </span>
            </div>

            {/* Actor + time */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 2, flexWrap: "wrap" }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
                @{event.actor.displayName}
              </span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-muted ?? cds-text-placeholder)" }}>
                ·
              </span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
                {formatDateTime(event.timestamp)}
              </span>
            </div>

            {/* Error highlight */}
            {event.outcome === "FAILURE" && event.description && (
              <p style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                color: "var(--cds-support-error)",
                marginTop: 3, lineHeight: 1.4,
              }}>
                {event.description}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
