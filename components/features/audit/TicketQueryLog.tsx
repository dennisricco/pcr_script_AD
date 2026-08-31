/**
 * TicketQueryLog — shows the full pipeline journey of a specific ticket.
 *
 * Renders as a two-column layout: the PipelineStageTracker (horizontal summary)
 * on top, and the AuditTimeline (detailed event log) below. Used both on the
 * /audit/[ticketKey] page and embedded in the execution log detail view.
 */

import type { TicketPipelineLog } from "@/types/audit.types";
import PipelineStageTracker from "@/components/features/pipeline/PipelineStageTracker";
import AuditTimeline from "@/components/features/audit/AuditTimeline";
import type { PipelineStage } from "@/types/execution.types";

interface TicketQueryLogProps {
  log: TicketPipelineLog;
}

export default function TicketQueryLog({ log }: TicketQueryLogProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Stage tracker summary */}
      <div style={{
        border: "1px solid var(--cds-border-subtle)",
        background: "var(--cds-layer-01)",
        padding: "20px 24px",
      }}>
        <PipelineStageTracker
          ticketKey={log.ticketKey}
          currentStage={log.currentStage as PipelineStage}
          events={log.events}
        />
      </div>

      {/* Detailed timeline */}
      <div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
            Detailed Event Log
          </p>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
            {log.events.length} event{log.events.length !== 1 ? "s" : ""}
          </span>
        </div>
        <div style={{ border: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-01)", padding: "16px 20px" }}>
          <AuditTimeline events={log.events} />
        </div>
      </div>

      {/* Timing summary */}
      {log.completedAt && (
        <div style={{
          display: "grid", gridTemplateColumns: "repeat(3, 1fr)",
          border: "1px solid var(--cds-border-subtle)",
          overflow: "hidden",
        }}>
          {[
            { label: "Started",   value: log.startedAt },
            { label: "Completed", value: log.completedAt ?? "—" },
            {
              label: "Duration",
              value: log.completedAt
                ? formatDuration(
                    new Date(log.startedAt).getTime(),
                    new Date(log.completedAt).getTime()
                  )
                : "In progress",
            },
          ].map((item, i) => (
            <div key={item.label} style={{
              padding: "14px 16px",
              background: "var(--cds-layer-01)",
              borderRight: i < 2 ? "1px solid var(--cds-border-subtle)" : undefined,
            }}>
              <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", marginBottom: 6 }}>
                {item.label}
              </p>
              <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-primary)", margin: 0 }}>
                {item.value}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function formatDuration(startMs: number, endMs: number): string {
  const diffMs = endMs - startMs;
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSec = seconds % 60;
  if (minutes < 60) return `${minutes}m ${remainingSec}s`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}
