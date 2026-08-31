"use client";

/**
 * ExecutionGate — the final authorization checkpoint before Oracle DB execution.
 *
 * This component wraps the execution trigger buttons and only renders them
 * when a valid, APPROVED ApprovalRequest exists for the selected tickets.
 * If no approval exists, it shows the current blocking reason clearly.
 *
 * The gate enforces three conditions:
 *   1. The user has APPROVER role or higher.
 *   2. An ApprovalRequest with status=APPROVED exists for the previewId.
 *   3. The scriptHash of the approval matches the current preview hash.
 *      (Prevents execution if the script was regenerated after approval.)
 */

import type { ApprovalRequest } from "@/types/approval.types";
import type { SessionUser } from "@/types/auth.types";
import type { ScriptPreviewSummary } from "@/types/script.types";
import { can } from "@/lib/permissions";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

interface ExecutionGateProps {
  user: SessionUser;
  approval: ApprovalRequest | null;
  preview: ScriptPreviewSummary | null;
  onTriggerExport: () => Promise<void>;
  onTriggerSlice: () => Promise<void>;
  exportLoading?: boolean;
  sliceLoading?: boolean;
}

export default function ExecutionGate({
  user,
  approval,
  preview,
  onTriggerExport,
  onTriggerSlice,
  exportLoading = false,
  sliceLoading  = false,
}: ExecutionGateProps) {
  const hasRole      = can.triggerExecution(user);
  const isApproved   = approval?.status === "APPROVED";
  const hashMatches  = approval && preview
    ? approval.scriptHash === preview.scriptHash
    : false;
  const canExecute   = hasRole && isApproved && hashMatches;

  // Determine the blocking reason for the UI message
  const blockReason = !hasRole
    ? `Your role (${user.role}) does not have execution permission. An APPROVER or ADMIN must trigger execution.`
    : !approval
    ? "No approval request found. Submit the reviewed script for approval first."
    : approval.status === "PENDING"
    ? "Waiting for an approver to review and approve this request."
    : approval.status === "REJECTED"
    ? `Execution was rejected. Reason: ${approval.reviewNote ?? "No reason provided."}`
    : approval.status === "EXPIRED"
    ? "The approval request has expired. Please submit a new request."
    : !hashMatches
    ? "Script hash mismatch — the script was regenerated after approval. A new approval is required."
    : null;

  return (
    <div style={{
      border: `1px solid ${canExecute ? "rgba(25,128,56,0.4)" : "var(--cds-border-subtle)"}`,
      background: canExecute ? "rgba(25,128,56,0.06)" : "var(--cds-layer-01)",
      padding: "16px 20px",
      display: "flex",
      flexDirection: "column",
      gap: 14,
      transition: "all 200ms ease",
    }}>
      {/* Gate header */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{
          width: 8, height: 8, borderRadius: "50%",
          background: canExecute ? "var(--cds-support-success)" : "var(--cds-border-strong)",
          boxShadow: canExecute ? "0 0 8px var(--cds-support-success)" : "none",
        }} aria-hidden="true" />
        <h4 style={{ fontSize: 13, fontWeight: 500, color: "var(--cds-text-primary)", margin: 0 }}>
          Execution Gate
        </h4>
        {approval && (
          <Badge variant={isApproved ? "green" : approval.status === "REJECTED" ? "red" : "yellow"}>
            {approval.status}
          </Badge>
        )}
      </div>

      {/* Blocking reason */}
      {blockReason && (
        <div style={{
          padding: "8px 12px",
          background: "var(--cds-layer-02)",
          borderLeft: "3px solid var(--cds-support-warning)",
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: "var(--cds-text-secondary)",
          lineHeight: 1.6,
        }}>
          {blockReason}
        </div>
      )}

      {/* Approval metadata */}
      {approval && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <div>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 3 }}>Approved By</p>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-primary)" }}>
              {approval.reviewedByName ?? "—"}
            </p>
          </div>
          <div>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 3 }}>Review Note</p>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-secondary)", fontStyle: "italic" }}>
              {approval.reviewNote ?? "—"}
            </p>
          </div>
        </div>
      )}

      {/* Execution buttons — only shown when gate is open */}
      {canExecute && (
        <div style={{ display: "flex", gap: 8, paddingTop: 4 }}>
          <Button
            variant="primary"
            onClick={onTriggerExport}
            loading={exportLoading}
            disabled={sliceLoading}
            leftIcon={
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 14, height: 14 }} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
              </svg>
            }
          >
            Export to XLSX
          </Button>
          <Button
            variant="secondary"
            onClick={onTriggerSlice}
            loading={sliceLoading}
            disabled={exportLoading}
            leftIcon={
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 14, height: 14 }} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0 0 20.25 18V6A2.25 2.25 0 0 0 18 3.75H6A2.25 2.25 0 0 0 3.75 6v12A2.25 2.25 0 0 0 6 20.25Z" />
              </svg>
            }
          >
            Slice Description
          </Button>
        </div>
      )}
    </div>
  );
}
