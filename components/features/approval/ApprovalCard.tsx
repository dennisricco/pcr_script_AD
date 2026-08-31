"use client";

/**
 * ApprovalCard — single approval request card used in both tab views.
 */

import { useState } from "react";
import Link from "next/link";
import type { ApprovalRequest, ApprovalDecision } from "@/types/approval.types";
import { formatDateTime } from "@/lib/formatters";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { MIN_REVIEW_NOTE_LENGTH } from "@/lib/constants";

const priorityVariant: Record<string, "red" | "yellow" | "blue" | "gray"> = {
  CRITICAL: "red", HIGH: "yellow", NORMAL: "blue", LOW: "gray",
};

const statusVariant: Record<string, "yellow" | "green" | "red" | "gray"> = {
  PENDING: "yellow", APPROVED: "green", REJECTED: "red",
  EXPIRED: "gray", CANCELLED: "gray",
};

interface ApprovalCardProps {
  approval: ApprovalRequest;
  currentUserId: string;
  canDecide: boolean;
  onDecide?: (id: string, decision: ApprovalDecision, note: string) => void;
}

export default function ApprovalCard({
  approval, currentUserId, canDecide, onDecide,
}: ApprovalCardProps) {
  const [expanded,  setExpanded]  = useState(false);
  const [note,      setNote]      = useState("");
  const [deciding,  setDeciding]  = useState<ApprovalDecision | null>(null);

  const isSelf   = approval.requestedBy === currentUserId;
  const isPending = approval.status === "PENDING";

  // Check if approval is expiring soon (< 4h)
  const expiresIn = new Date(approval.expiresAt).getTime() - Date.now();
  const isExpiringSoon = expiresIn > 0 && expiresIn < 4 * 60 * 60 * 1000;

  async function handleDecide(decision: ApprovalDecision) {
    if (!note.trim() || note.trim().length < MIN_REVIEW_NOTE_LENGTH) return;
    setDeciding(decision);
    await new Promise((r) => setTimeout(r, 800)); // mock
    onDecide?.(approval.id, decision, note);
    setDeciding(null);
  }

  return (
    <div style={{
      border: "1px solid var(--cds-border-subtle)",
      background: "var(--cds-layer-01)",
      overflow: "hidden",
      borderLeft: `3px solid ${
        approval.status === "PENDING" ? "var(--cds-support-warning)"
        : approval.status === "APPROVED" ? "var(--cds-support-success)"
        : approval.status === "REJECTED" ? "var(--cds-support-error)"
        : "var(--cds-border-strong)"
      }`,
    }}>
      {/* Card header */}
      <div style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
        {/* Top row */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            {approval.ticketKeys.map((k) => (
              <span key={k} style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 700, color: "var(--cds-interactive)" }}>
                {k}
              </span>
            ))}
            <Badge variant={priorityVariant[approval.priority] ?? "gray"}>{approval.priority}</Badge>
            <Badge variant={statusVariant[approval.status] ?? "gray"} dot>{approval.status}</Badge>
            {isExpiringSoon && isPending && (
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-support-error)" }}>
                ⚠ Expires soon
              </span>
            )}
          </div>

          <Link href={`/approvals/${approval.id}`} style={{
            fontFamily: "var(--font-mono)", fontSize: 11,
            color: "var(--cds-interactive)", textDecoration: "none",
            padding: "3px 10px", background: "var(--cds-tag-blue-bg)",
            flexShrink: 0,
          }}>
            Full Review →
          </Link>
        </div>

        {/* Meta */}
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          <MetaItem label="By"       value={`@${approval.requestedByName}`} mono />
          <MetaItem label="Requested" value={formatDateTime(approval.requestedAt)} mono />
          <MetaItem label="Expires"   value={formatDateTime(approval.expiresAt)} mono
            accent={isExpiringSoon && isPending} />
          {approval.reviewedByName && (
            <MetaItem label="Reviewed by" value={`@${approval.reviewedByName}`} mono />
          )}
        </div>

        {/* Operator note preview */}
        <div style={{
          padding: "8px 12px",
          background: "var(--cds-layer-02)",
          borderLeft: "3px solid var(--cds-interactive)",
          fontSize: 12, color: "var(--cds-text-secondary)", lineHeight: 1.5,
        }}>
          {approval.operatorNote}
        </div>

        {/* Review note (if decided) */}
        {approval.reviewNote && (
          <div style={{
            padding: "8px 12px",
            background: approval.status === "APPROVED" ? "rgba(25,128,56,0.08)" : "var(--cds-tag-red-bg)",
            borderLeft: `3px solid ${approval.status === "APPROVED" ? "var(--cds-support-success)" : "var(--cds-support-error)"}`,
            fontSize: 12, color: "var(--cds-text-secondary)", fontStyle: "italic",
          }}>
            "{approval.reviewNote}"
            {approval.reviewedByName && (
              <span style={{ display: "block", fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)", marginTop: 4, fontStyle: "normal" }}>
                — @{approval.reviewedByName} · {formatDateTime(approval.reviewedAt ?? "")}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Quick decide panel — only for approvers on pending requests they didn't submit */}
      {isPending && canDecide && !isSelf && (
        <div style={{
          borderTop: "1px solid var(--cds-border-subtle)",
          background: "var(--cds-layer-02)",
        }}>
          <button
            onClick={() => setExpanded((v) => !v)}
            style={{
              width: "100%", padding: "8px 16px",
              display: "flex", alignItems: "center", justifyContent: "space-between",
              background: "none", border: "none", cursor: "pointer",
              fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)",
            }}
          >
            Quick Decision
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}
              style={{ width: 13, height: 13, transform: expanded ? "rotate(180deg)" : "none", transition: "transform var(--tr-fast)" }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
            </svg>
          </button>

          {expanded && (
            <div style={{ padding: "0 16px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Review note (required, min 10 chars)…"
                rows={2}
                style={{
                  width: "100%", padding: "8px 10px",
                  fontFamily: "var(--font-sans)", fontSize: 12,
                  color: "var(--cds-text-primary)",
                  background: "var(--cds-layer-01)",
                  border: "none",
                  borderBottom: `1px solid ${note.trim().length >= MIN_REVIEW_NOTE_LENGTH ? "var(--cds-support-success)" : "var(--cds-border-strong)"}`,
                  resize: "none", outline: "none", lineHeight: 1.5,
                }}
              />
              <div style={{ display: "flex", gap: 8 }}>
                <Button
                  variant="primary"
                  size="sm"
                  loading={deciding === "APPROVE"}
                  disabled={note.trim().length < MIN_REVIEW_NOTE_LENGTH || deciding === "REJECT"}
                  onClick={() => handleDecide("APPROVE")}
                  style={{ background: "var(--cds-support-success)" }}
                >
                  Approve
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  loading={deciding === "REJECT"}
                  disabled={note.trim().length < MIN_REVIEW_NOTE_LENGTH || deciding === "APPROVE"}
                  onClick={() => handleDecide("REJECT")}
                >
                  Reject
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Self-approval prohibition notice */}
      {isPending && canDecide && isSelf && (
        <div style={{
          padding: "8px 16px",
          borderTop: "1px solid var(--cds-border-subtle)",
          background: "var(--cds-layer-02)",
          fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)",
        }}>
          You cannot approve your own request.
        </div>
      )}
    </div>
  );
}

function MetaItem({ label, value, mono = false, accent = false }: {
  label: string; value: string; mono?: boolean; accent?: boolean;
}) {
  return (
    <div>
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--cds-text-placeholder)", letterSpacing: "0.06em", textTransform: "uppercase", marginRight: 4 }}>
        {label}:
      </span>
      <span style={{ fontFamily: mono ? "var(--font-mono)" : "var(--font-sans)", fontSize: 11, color: accent ? "var(--cds-support-error)" : "var(--cds-text-secondary)" }}>
        {value}
      </span>
    </div>
  );
}
