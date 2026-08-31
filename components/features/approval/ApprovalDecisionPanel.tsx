"use client";

/**
 * ApprovalDecisionPanel — approver's interface for reviewing and deciding.
 *
 * Presented to APPROVER+ users on the /approvals/[id] page. The approver
 * sees the request details, the submitter's note, and the script preview
 * (read-only). They must then provide a mandatory review note before
 * choosing APPROVE or REJECT.
 *
 * Security: The self-approval prohibition is checked via `can.makeApprovalDecision`
 * before this component is rendered. The backend also enforces this independently.
 */

import { useState } from "react";
import type { ApprovalRequest } from "@/types/approval.types";
import type { SessionUser } from "@/types/auth.types";
import { MIN_REVIEW_NOTE_LENGTH } from "@/lib/constants";
import { can } from "@/lib/permissions";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { formatDateTime } from "@/lib/formatters";

interface ApprovalDecisionPanelProps {
  approval: ApprovalRequest;
  currentUser: SessionUser;
  onDecide: (decision: "APPROVE" | "REJECT", note: string) => Promise<void>;
}

export default function ApprovalDecisionPanel({
  approval,
  currentUser,
  onDecide,
}: ApprovalDecisionPanelProps) {
  const [note, setNote]       = useState("");
  const [loading, setLoading] = useState<"APPROVE" | "REJECT" | null>(null);
  const [error, setError]     = useState<string | null>(null);

  const canDecide  = can.makeApprovalDecision(currentUser, approval.requestedBy);
  const noteValid  = note.trim().length >= MIN_REVIEW_NOTE_LENGTH;
  const isPending  = approval.status === "PENDING";

  async function handleDecide(decision: "APPROVE" | "REJECT") {
    if (!noteValid || !canDecide) return;
    setLoading(decision);
    setError(null);
    try {
      await onDecide(decision, note.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Decision failed.");
    } finally {
      setLoading(null);
    }
  }

  const priorityVariant: Record<string, "red" | "yellow" | "blue" | "gray"> = {
    CRITICAL: "red",
    HIGH:     "yellow",
    NORMAL:   "blue",
    LOW:      "gray",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Request summary */}
      <div style={{
        border: "1px solid var(--cds-border-subtle)",
        background: "var(--cds-layer-01)",
        padding: "16px 20px",
        display: "flex",
        flexDirection: "column",
        gap: 14,
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--cds-text-primary)", margin: 0 }}>
            Approval Request
          </h3>
          <div style={{ display: "flex", gap: 8 }}>
            <Badge variant={priorityVariant[approval.priority] ?? "gray"}>
              {approval.priority}
            </Badge>
            <Badge variant={approval.status === "APPROVED" ? "green" : approval.status === "REJECTED" ? "red" : "yellow"}>
              {approval.status}
            </Badge>
          </div>
        </div>

        {/* Details grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <MetaField label="Requested By" value={approval.requestedByName} mono />
          <MetaField label="Requested At" value={formatDateTime(approval.requestedAt)} mono />
          <MetaField label="Expires At"   value={formatDateTime(approval.expiresAt)} mono />
          <MetaField label="Tickets"      value={approval.ticketKeys.join(", ")} mono />
        </div>

        {/* Operator note */}
        <div>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", marginBottom: 6 }}>
            Operator Justification
          </p>
          <div style={{
            padding: "10px 12px",
            background: "var(--cds-layer-02)",
            borderLeft: "3px solid var(--cds-interactive)",
            fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--cds-text-primary)", lineHeight: 1.6,
          }}>
            {approval.operatorNote}
          </div>
        </div>

        {/* Script hash */}
        <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
          Script SHA-256: <span style={{ color: "var(--cds-interactive)" }}>{approval.scriptHash}</span>
        </p>
      </div>

      {/* Self-approval block */}
      {!canDecide && (
        <div style={{
          padding: "12px 16px",
          background: "var(--cds-tag-yellow-bg)",
          borderLeft: "3px solid var(--cds-support-warning)",
          fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-tag-yellow-text)",
        }}>
          {currentUser.id === approval.requestedBy
            ? "You cannot approve your own request. Another APPROVER must review this."
            : `Your role (${currentUser.role}) does not have approval permission.`}
        </div>
      )}

      {/* Decision form — only for pending requests with permission */}
      {isPending && canDecide && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ borderLeft: "3px solid var(--cds-border-strong)", paddingLeft: 12 }}>
            <h4 style={{ fontSize: 13, fontWeight: 500, color: "var(--cds-text-primary)", margin: 0 }}>
              Your Decision
            </h4>
            <p style={{ fontSize: 12, color: "var(--cds-text-secondary)", marginTop: 3 }}>
              Review the script content above, then provide a mandatory note explaining your decision.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label htmlFor="review-note" style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
              Review Note <span style={{ color: "var(--cds-support-error)" }}>*</span>
            </label>
            <textarea
              id="review-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Provide your review decision rationale. If rejecting, explain what needs to change…"
              rows={3}
              style={{
                width: "100%",
                padding: "10px 12px",
                fontFamily: "var(--font-sans)", fontSize: 13,
                color: "var(--cds-text-primary)",
                background: "var(--cds-layer-01)",
                border: "none",
                borderBottom: `1px solid ${noteValid ? "var(--cds-support-success)" : "var(--cds-border-strong)"}`,
                resize: "vertical", outline: "none", lineHeight: 1.6,
              }}
            />
            <p style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: noteValid ? "var(--cds-support-success)" : "var(--cds-text-placeholder)" }}>
              {note.trim().length} / {MIN_REVIEW_NOTE_LENGTH} minimum
            </p>
          </div>

          {error && (
            <div style={{
              padding: "8px 12px",
              background: "var(--cds-tag-red-bg)",
              borderLeft: "3px solid var(--cds-support-error)",
              fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-tag-red-text)",
            }}>
              {error}
            </div>
          )}

          <div style={{ display: "flex", gap: 8 }}>
            <Button
              variant="primary"
              onClick={() => handleDecide("APPROVE")}
              loading={loading === "APPROVE"}
              disabled={!noteValid || loading === "REJECT"}
              style={{ background: "var(--cds-support-success)" }}
            >
              Approve & Authorise
            </Button>
            <Button
              variant="danger"
              onClick={() => handleDecide("REJECT")}
              loading={loading === "REJECT"}
              disabled={!noteValid || loading === "APPROVE"}
            >
              Reject
            </Button>
          </div>
        </div>
      )}

      {/* Already decided */}
      {!isPending && approval.reviewedByName && (
        <div style={{
          padding: "12px 16px",
          background: approval.status === "APPROVED" ? "rgba(25,128,56,0.08)" : "var(--cds-tag-red-bg)",
          borderLeft: `3px solid ${approval.status === "APPROVED" ? "var(--cds-support-success)" : "var(--cds-support-error)"}`,
          display: "flex", flexDirection: "column", gap: 4,
        }}>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 600, color: approval.status === "APPROVED" ? "var(--cds-support-success)" : "var(--cds-support-error)" }}>
            {approval.status === "APPROVED" ? "✓ Approved" : "✗ Rejected"} by {approval.reviewedByName}
          </p>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)", fontStyle: "italic" }}>
            "{approval.reviewNote}"
          </p>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
            {formatDateTime(approval.reviewedAt)}
          </p>
        </div>
      )}
    </div>
  );
}

function MetaField({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", marginBottom: 3 }}>
        {label}
      </p>
      <p style={{ fontFamily: mono ? "var(--font-mono)" : "var(--font-sans)", fontSize: 12, color: "var(--cds-text-primary)", margin: 0 }}>
        {value}
      </p>
    </div>
  );
}
