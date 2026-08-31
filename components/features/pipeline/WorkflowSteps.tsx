/**
 * WorkflowSteps — horizontal step indicator for the 5-stage pipeline workflow.
 *
 * Different from PipelineStageTracker (which shows Oracle DB commit history),
 * this component shows the *UI workflow* the user is currently in — giving
 * them orientation within the multi-step pipeline page.
 */

import type { PipelineWorkflowStage } from "@/hooks/usePipeline";

interface WorkflowStep {
  id: PipelineWorkflowStage;
  label: string;
  description: string;
}

const STEPS: WorkflowStep[] = [
  {
    id:          "ticket_selection",
    label:       "1. Select Tickets",
    description: "Choose JIRA tickets",
  },
  {
    id:          "script_preview",
    label:       "2. Review Script",
    description: "Inspect generated SQL",
  },
  {
    id:          "approval_request",
    label:       "3. Submit",
    description: "Request authorization",
  },
  {
    id:          "await_approval",
    label:       "4. Awaiting Approval",
    description: "Approver reviews request",
  },
  {
    id:          "execution",
    label:       "5. Execute",
    description: "Commit to Oracle DB",
  },
];

const STAGE_INDEX: Record<PipelineWorkflowStage, number> = {
  ticket_selection: 0,
  script_preview:   1,
  approval_request: 2,
  await_approval:   3,
  execution:        4,
};

interface WorkflowStepsProps {
  currentStage: PipelineWorkflowStage;
}

export default function WorkflowSteps({ currentStage }: WorkflowStepsProps) {
  const currentIdx = STAGE_INDEX[currentStage];

  return (
    <div style={{ width: "100%", overflowX: "auto" }}>
      <div style={{
        display: "grid",
        gridTemplateColumns: `repeat(${STEPS.length}, 1fr)`,
        minWidth: 640,
        position: "relative",
      }}>
        {/* Connector line */}
        <div style={{
          position: "absolute",
          top: 14,
          left: "10%",
          right: "10%",
          height: 1,
          background: "var(--cds-border-subtle)",
          zIndex: 0,
        }} aria-hidden="true" />

        {STEPS.map((step, idx) => {
          const isDone   = idx < currentIdx;
          const isActive = idx === currentIdx;
          const isPending = idx > currentIdx;

          const color = isDone
            ? "var(--cds-support-success)"
            : isActive
            ? "var(--cds-interactive)"
            : "var(--cds-border-strong)";

          return (
            <div
              key={step.id}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
                position: "relative",
                zIndex: 1,
              }}
            >
              {/* Circle */}
              <div style={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                border: `2px solid ${color}`,
                background: isDone ? color : isActive ? "rgba(15,98,254,0.1)" : "var(--cds-layer-01)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "all 200ms ease",
              }}>
                {isDone ? (
                  <svg viewBox="0 0 16 16" fill="none" style={{ width: 10, height: 10 }}>
                    <path d="M2.5 8l4 4 7-8" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  <span style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: 10,
                    fontWeight: 600,
                    color: isActive ? "var(--cds-interactive)" : "var(--cds-text-placeholder)",
                  }}>
                    {idx + 1}
                  </span>
                )}
              </div>

              {/* Labels */}
              <div style={{ textAlign: "center" }}>
                <p style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 11,
                  fontWeight: isActive ? 600 : 400,
                  color: isPending ? "var(--cds-text-placeholder)" : "var(--cds-text-primary)",
                  margin: 0,
                  whiteSpace: "nowrap",
                }}>
                  {step.label}
                </p>
                <p style={{
                  fontSize: 10,
                  color: "var(--cds-text-placeholder)",
                  margin: "2px 0 0",
                  whiteSpace: "nowrap",
                }}>
                  {step.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
