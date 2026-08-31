"use client";

/**
 * PipelinePanel — the main orchestrator of the 5-stage pipeline workflow.
 *
 * This single Client Component manages all user interactions across the pipeline:
 * ticket selection → script preview → approval request → await approval → execution.
 *
 * Each stage renders a distinct sub-panel. Transitions are managed by usePipeline.
 * The `user` prop (passed from the Server Component parent) drives all RBAC checks.
 */

import type { JiraTicket } from "@/types/jira.types";
import type { SessionUser } from "@/types/auth.types";
import { usePipeline } from "@/hooks/usePipeline";
import WorkflowSteps from "@/components/features/pipeline/WorkflowSteps";
import TicketSelector from "@/components/features/upload/TicketSelector";
import ScriptPreviewPanel from "@/components/features/pipeline/ScriptPreviewPanel";
import ApprovalRequestForm from "@/components/features/pipeline/ApprovalRequestForm";
import ExecutionGate from "@/components/features/pipeline/ExecutionGate";
import JobProgressCard from "@/components/features/upload/JobProgressCard";
import Button from "@/components/ui/Button";
import ErrorAlert from "@/components/ui/ErrorAlert";
import { can } from "@/lib/permissions";

interface PipelinePanelProps {
  tickets: JiraTicket[];
  user: SessionUser;
}

export default function PipelinePanel({ tickets, user }: PipelinePanelProps) {
  const {
    state,
    generatePreviews,
    reviewPreview,
    proceedToApproval,
    submitApproval,
    triggerExport,
    triggerSlice,
    reset,
    goBack,
  } = usePipeline();

  const { stage, selectedTickets, previews, approval, exportJob, sliceJob, loading, error } = state;

  const allReviewed = previews.length > 0 && previews.every(
    (p) => p.status === "reviewed" || p.status === "submitted"
      || p.status === "approved" || p.status === "executed"
  );

  const previewSummaries = previews.map((p) => ({
    id: p.id,
    ticketKey: p.ticketKey,
    ticketSummary: p.ticketSummary,
    scriptHash: p.scriptHash,
    status: p.status,
    lineCount: p.lineCount,
    estimatedRowsAffected: p.estimatedRowsAffected,
    generatedAt: p.generatedAt,
    version: p.version,
  }));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Workflow step indicator */}
      <div style={{
        padding: "20px 24px",
        border: "1px solid var(--cds-border-subtle)",
        background: "var(--cds-layer-01)",
      }}>
        <WorkflowSteps currentStage={stage} />
      </div>

      {/* Error banner */}
      {error && (
        <ErrorAlert title="Pipeline Error" message={error} />
      )}

      {/* ── STAGE 1: Ticket Selection ─────────────────────────────── */}
      {stage === "ticket_selection" && (
        <StageCard
          title="Select JIRA Tickets"
          subtitle="Choose the tickets whose scripts will be generated and reviewed before execution."
        >
          <TicketSelector
            tickets={tickets}
            selected={selectedTickets.length > 0 ? selectedTickets : []}
            onChange={(keys) => {
              // Directly update via a local handler since usePipeline doesn't
              // track selectedTickets separately — we pass on generate call.
              state.selectedTickets.splice(0, state.selectedTickets.length, ...keys);
            }}
          />
          <div style={{ marginTop: 16 }}>
            <SelectedTicketsPanel
              tickets={tickets}
              selected={state.selectedTickets}
              onSelectionChange={(keys) => {
                state.selectedTickets.splice(0, state.selectedTickets.length, ...keys);
              }}
            />
          </div>
          {can.generateScriptPreview(user) ? (
            <Button
              variant="primary"
              loading={loading}
              disabled={state.selectedTickets.length === 0}
              style={{ marginTop: 16 }}
              onClick={() => generatePreviews([...state.selectedTickets])}
              leftIcon={
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 14, height: 14 }} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75 22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3-4.5 16.5" />
                </svg>
              }
            >
              Generate Script Preview
            </Button>
          ) : (
            <p style={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--cds-support-warning)", marginTop: 12 }}>
              Your role ({user.role}) cannot generate script previews.
            </p>
          )}
        </StageCard>
      )}

      {/* ── STAGE 2: Script Preview ───────────────────────────────── */}
      {stage === "script_preview" && (
        <StageCard
          title="Review Generated Scripts"
          subtitle="Read the full SQL content carefully. You must scroll to the bottom of each script before marking it as reviewed."
          action={
            <Button variant="ghost" size="sm" onClick={goBack}>← Back</Button>
          }
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {previews.map((preview) => (
              <ScriptPreviewPanel
                key={preview.id}
                preview={preview}
                onMarkReviewed={reviewPreview}
                readOnly={!can.generateScriptPreview(user)}
              />
            ))}
          </div>

          {allReviewed && can.submitForApproval(user) && (
            <div style={{
              marginTop: 20,
              padding: "12px 16px",
              background: "rgba(25,128,56,0.08)",
              borderLeft: "3px solid var(--cds-support-success)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}>
              <p style={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--cds-support-success)" }}>
                ✓ All {previews.length} script{previews.length !== 1 ? "s" : ""} reviewed. Ready to submit for approval.
              </p>
              <Button variant="primary" onClick={proceedToApproval}>
                Proceed to Approval →
              </Button>
            </div>
          )}
        </StageCard>
      )}

      {/* ── STAGE 3: Approval Request Form ───────────────────────── */}
      {stage === "approval_request" && (
        <StageCard
          title="Submit for Approval"
          subtitle="An approver will review the scripts and your justification before authorising execution."
          action={
            <Button variant="ghost" size="sm" onClick={goBack}>← Back</Button>
          }
        >
          <ApprovalRequestForm
            previews={previews}
            environment="PRE_PROD"
            onSubmit={submitApproval}
            onCancel={goBack}
          />
        </StageCard>
      )}

      {/* ── STAGE 4: Awaiting Approval ────────────────────────────── */}
      {stage === "await_approval" && approval && (
        <StageCard
          title="Awaiting Approval"
          subtitle="Your request has been submitted. The execution gate will open automatically once an approver approves."
        >
          <ApprovalStatusWatcher approval={approval} />
        </StageCard>
      )}

      {/* ── STAGE 5: Execution ───────────────────────────────────── */}
      {stage === "execution" && approval && (
        <StageCard
          title="Execution"
          subtitle="The approval gate is open. Trigger the pipeline jobs to commit to Oracle DB."
        >
          <ExecutionGate
            user={user}
            approval={approval}
            preview={previewSummaries[0] ?? null}
            onTriggerExport={triggerExport}
            onTriggerSlice={triggerSlice}
            exportLoading={exportJob?.status === "running" || exportJob?.status === "pending"}
            sliceLoading={sliceJob?.status === "running" || sliceJob?.status === "pending"}
          />

          {/* Job progress cards */}
          {(exportJob || sliceJob) && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 16 }}>
              {exportJob && (
                <JobProgressCard
                  title="XLSX Export → Apps Script"
                  jobData={exportJob}
                  isPolling={exportJob.status === "running" || exportJob.status === "pending"}
                  progress={(exportJob as { progress?: number }).progress ?? 0}
                  error={null}
                />
              )}
              {sliceJob && (
                <JobProgressCard
                  title="Slice Description Process"
                  jobData={sliceJob}
                  isPolling={sliceJob.status === "running" || sliceJob.status === "pending"}
                  progress={(sliceJob as { progress?: number }).progress ?? 0}
                  error={null}
                />
              )}
            </div>
          )}

          {/* Reset after completion */}
          {(exportJob?.status === "completed" || sliceJob?.status === "completed") && (
            <div style={{ marginTop: 20, display: "flex", gap: 12, alignItems: "center" }}>
              <p style={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--cds-support-success)" }}>
                ✓ Pipeline job completed. Results visible in Execution Log.
              </p>
              <Button variant="ghost" size="sm" onClick={reset}>
                Start New Pipeline Run
              </Button>
            </div>
          )}
        </StageCard>
      )}
    </div>
  );
}

/* ── Sub-components ─────────────────────────────────────────────────── */

function StageCard({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div style={{
      border: "1px solid var(--cds-border-subtle)",
      background: "var(--cds-layer-01)",
      overflow: "hidden",
    }}>
      {/* Card header */}
      <div style={{
        padding: "16px 20px",
        borderBottom: "1px solid var(--cds-border-subtle)",
        background: "var(--cds-layer-02)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 12,
      }}>
        <div>
          <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--cds-text-primary)", margin: 0 }}>
            {title}
          </h3>
          <p style={{ fontSize: 12, color: "var(--cds-text-secondary)", margin: "3px 0 0" }}>
            {subtitle}
          </p>
        </div>
        {action}
      </div>

      {/* Card body */}
      <div style={{ padding: "20px" }}>
        {children}
      </div>
    </div>
  );
}

/** Shows the current approval status with live polling indicator. */
function ApprovalStatusWatcher({ approval }: { approval: import("@/types/approval.types").ApprovalRequest }) {
  const statusConfig = {
    PENDING: {
      color: "var(--cds-support-warning)",
      bg: "var(--cds-tag-yellow-bg)",
      icon: "⏳",
      message: "Waiting for an approver to review your request.",
    },
    APPROVED: {
      color: "var(--cds-support-success)",
      bg: "rgba(25,128,56,0.08)",
      icon: "✓",
      message: "Request approved. Proceeding to execution stage…",
    },
    REJECTED: {
      color: "var(--cds-support-error)",
      bg: "var(--cds-tag-red-bg)",
      icon: "✗",
      message: `Rejected: ${approval.reviewNote ?? "No reason provided."}`,
    },
    EXPIRED: {
      color: "var(--cds-text-placeholder)",
      bg: "var(--cds-layer-02)",
      icon: "⌛",
      message: "Request expired without a decision. Please resubmit.",
    },
    CANCELLED: {
      color: "var(--cds-text-placeholder)",
      bg: "var(--cds-layer-02)",
      icon: "—",
      message: "Request was cancelled.",
    },
  };

  const config = statusConfig[approval.status];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{
        padding: "14px 16px",
        background: config.bg,
        borderLeft: `3px solid ${config.color}`,
        display: "flex",
        alignItems: "flex-start",
        gap: 10,
      }}>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 16, color: config.color }}>
          {config.icon}
        </span>
        <div>
          <p style={{ fontSize: 13, fontWeight: 500, color: config.color, margin: 0 }}>
            {approval.status}
          </p>
          <p style={{ fontSize: 12, color: "var(--cds-text-secondary)", margin: "4px 0 0" }}>
            {config.message}
          </p>
        </div>
      </div>

      {/* Request details */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <InfoRow label="Request ID" value={approval.id.slice(0, 8) + "…"} />
        <InfoRow label="Priority"   value={approval.priority} />
        <InfoRow label="Submitted"  value={approval.requestedAt} />
        <InfoRow label="Expires"    value={approval.expiresAt} />
      </div>

      {approval.status === "PENDING" && (
        <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
          Status updates automatically every 10 seconds.
        </p>
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", marginBottom: 3 }}>
        {label}
      </p>
      <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-primary)", margin: 0 }}>
        {value}
      </p>
    </div>
  );
}

/** Stateful ticket selector that manages its own selection state within PipelinePanel. */
function SelectedTicketsPanel({
  tickets,
  selected,
  onSelectionChange,
}: {
  tickets: JiraTicket[];
  selected: string[];
  onSelectionChange: (keys: string[]) => void;
}) {
  if (selected.length === 0) return null;
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {selected.map((key) => {
        const ticket = tickets.find((t) => t.key === key);
        return (
          <div key={key} style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            padding: "3px 8px",
            background: "var(--cds-tag-blue-bg)",
            border: "1px solid var(--cds-interactive)",
            fontFamily: "var(--font-mono)", fontSize: 11,
          }}>
            <span style={{ color: "var(--cds-interactive)", fontWeight: 600 }}>{key}</span>
            {ticket && (
              <span style={{ color: "var(--cds-text-secondary)", maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {ticket.summary}
              </span>
            )}
            <button
              onClick={() => onSelectionChange(selected.filter((k) => k !== key))}
              style={{ background: "none", border: "none", cursor: "pointer", color: "var(--cds-text-placeholder)", padding: 0, lineHeight: 1 }}
              aria-label={`Remove ${key}`}
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
