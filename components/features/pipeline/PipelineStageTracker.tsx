/**
 * PipelineStageTracker — visual step indicator for a ticket's pipeline journey.
 *
 * Renders an ordered horizontal timeline of all pipeline stages. Each stage
 * shows its status (completed, active, pending, or failed), a timestamp when
 * available, and the actor who performed the action. This component is the
 * primary answer to "where is my query right now?"
 */

import type { PipelineStage } from "@/types/execution.types";
import type { AuditEvent } from "@/types/audit.types";
import { formatDateTime } from "@/lib/formatters";

const STAGE_ORDER: PipelineStage[] = [
  "TICKET_SELECTED",
  "SCRIPT_GENERATED",
  "PREVIEW_REVIEWED",
  "APPROVAL_REQUESTED",
  "APPROVAL_GRANTED",
  "EXECUTION_STARTED",
  "EXECUTION_COMPLETED",
];

const STAGE_LABELS: Record<PipelineStage, string> = {
  TICKET_SELECTED:    "Selected",
  SCRIPT_GENERATED:   "Preview Generated",
  PREVIEW_REVIEWED:   "Preview Reviewed",
  APPROVAL_REQUESTED: "Approval Requested",
  APPROVAL_GRANTED:   "Approved",
  EXECUTION_STARTED:  "Executing",
  EXECUTION_COMPLETED:"Committed to DB",
  EXECUTION_FAILED:   "Failed",
};

type StageStatus = "completed" | "active" | "failed" | "pending";

interface StagePoint {
  stage: PipelineStage;
  status: StageStatus;
  timestamp?: string;
  actor?: string;
}

function resolveStages(
  currentStage: PipelineStage,
  events: AuditEvent[]
): StagePoint[] {
  const eventMap = new Map<string, AuditEvent>();
  events.forEach((e) => eventMap.set(e.action, e));

  const currentIdx = STAGE_ORDER.indexOf(currentStage);
  const isFailed   = currentStage === "EXECUTION_FAILED";

  return STAGE_ORDER.map((stage, idx) => {
    const relatedAction = `PIPELINE_${stage}` as string;
    const evt = eventMap.get(relatedAction);
    let status: StageStatus = "pending";

    if (isFailed && idx === currentIdx) {
      status = "failed";
    } else if (idx < currentIdx) {
      status = "completed";
    } else if (idx === currentIdx) {
      status = "active";
    }

    return {
      stage,
      status,
      timestamp: evt?.timestamp,
      actor: evt?.actor?.displayName,
    };
  });
}

const statusColor: Record<StageStatus, string> = {
  completed: "var(--cds-support-success)",
  active:    "var(--cds-interactive)",
  failed:    "var(--cds-support-error)",
  pending:   "var(--cds-border-strong)",
};

const statusBg: Record<StageStatus, string> = {
  completed: "rgba(25,128,56,0.12)",
  active:    "rgba(15,98,254,0.12)",
  failed:    "rgba(218,30,40,0.12)",
  pending:   "var(--cds-layer-02)",
};

interface PipelineStageTrackerProps {
  currentStage: PipelineStage;
  ticketKey: string;
  events?: AuditEvent[];
}

export default function PipelineStageTracker({
  currentStage,
  ticketKey,
  events = [],
}: PipelineStageTrackerProps) {
  const stages = resolveStages(currentStage, events);

  return (
    <div style={{ width: "100%" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <div>
          <p style={{ fontSize: 11, fontFamily: "var(--font-mono)", fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", marginBottom: 3 }}>
            Pipeline Status
          </p>
          <p style={{ fontSize: 13, fontWeight: 500, color: "var(--cds-text-primary)", fontFamily: "var(--font-mono)" }}>
            {ticketKey}
          </p>
        </div>
        <span style={{
          fontFamily: "var(--font-mono)", fontSize: 11,
          padding: "3px 8px",
          background: statusBg[stages.find(s => s.stage === currentStage)?.status ?? "pending"],
          color: statusColor[stages.find(s => s.stage === currentStage)?.status ?? "pending"],
          border: `1px solid ${statusColor[stages.find(s => s.stage === currentStage)?.status ?? "pending"]}`,
        }}>
          {STAGE_LABELS[currentStage]}
        </span>
      </div>

      {/* Stage track */}
      <div style={{ position: "relative", overflowX: "auto" }}>
        {/* Connector line */}
        <div style={{
          position: "absolute",
          top: 14,
          left: 20,
          right: 20,
          height: 1,
          background: "var(--cds-border-subtle)",
          zIndex: 0,
        }} aria-hidden="true" />

        <div style={{
          display: "grid",
          gridTemplateColumns: `repeat(${STAGE_ORDER.length}, 1fr)`,
          gap: 4,
          position: "relative",
          zIndex: 1,
          minWidth: 600,
        }}>
          {stages.map((point) => (
            <div key={point.stage} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              {/* Circle */}
              <div style={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                background: point.status === "pending" ? "var(--cds-layer-01)" : statusBg[point.status],
                border: `2px solid ${statusColor[point.status]}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}>
                {point.status === "completed" && (
                  <svg viewBox="0 0 16 16" fill="none" style={{ width: 10, height: 10 }}>
                    <path d="M2.5 8l4 4 7-8" stroke="var(--cds-support-success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                {point.status === "failed" && (
                  <svg viewBox="0 0 16 16" fill="none" style={{ width: 10, height: 10 }}>
                    <path d="M4 4l8 8M12 4l-8 8" stroke="var(--cds-support-error)" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                )}
                {point.status === "active" && (
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--cds-interactive)" }} />
                )}
              </div>

              {/* Label */}
              <p style={{
                fontSize: 10,
                fontFamily: "var(--font-mono)",
                textAlign: "center",
                color: point.status === "pending" ? "var(--cds-text-placeholder)" : "var(--cds-text-secondary)",
                fontWeight: point.status !== "pending" ? 500 : 400,
                lineHeight: 1.3,
                maxWidth: 80,
              }}>
                {STAGE_LABELS[point.stage]}
              </p>

              {/* Timestamp */}
              {point.timestamp && (
                <p style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "var(--cds-text-placeholder)", textAlign: "center" }}>
                  {formatDateTime(point.timestamp)}
                </p>
              )}

              {/* Actor */}
              {point.actor && (
                <p style={{ fontSize: 9, fontFamily: "var(--font-mono)", color: "var(--cds-interactive)", textAlign: "center", maxWidth: 80, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  @{point.actor}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
