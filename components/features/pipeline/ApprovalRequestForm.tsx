"use client";

/**
 * ApprovalRequestForm — operator submits a reviewed script for approval.
 *
 * Only rendered after the operator has marked the script preview as reviewed.
 * The operator must provide a mandatory note explaining why this execution
 * is needed before they can submit. This note becomes part of the immutable
 * audit trail.
 */

import { useState } from "react";
import type { ApprovalPriority, ApprovalSubmitRequest } from "@/types/approval.types";
import type { ScriptPreview } from "@/types/script.types";
import { MIN_REVIEW_NOTE_LENGTH } from "@/lib/constants";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";

const PRIORITY_OPTIONS = [
  { value: "LOW",      label: "Low — no time constraint" },
  { value: "NORMAL",   label: "Normal — standard queue" },
  { value: "HIGH",     label: "High — needs prompt review" },
  { value: "CRITICAL", label: "Critical — urgent, SLA-bound" },
];

interface ApprovalRequestFormProps {
  previews:    ScriptPreview[];
  /** Harus PRE_PROD atau PROD — TEST tidak memerlukan approval */
  environment: "PRE_PROD" | "PROD";
  onSubmit:    (payload: ApprovalSubmitRequest) => Promise<void>;
  onCancel:    () => void;
}

export default function ApprovalRequestForm({
  previews,
  environment,
  onSubmit,
  onCancel,
}: ApprovalRequestFormProps) {
  const [note, setNote]         = useState("");
  const [priority, setPriority] = useState<ApprovalPriority>("NORMAL");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);

  const noteValid     = note.trim().length >= MIN_REVIEW_NOTE_LENGTH;
  const allReviewed   = previews.every(
    (p) => p.status === "reviewed" || p.status === "submitted"
  );
  const canSubmit     = noteValid && allReviewed && previews.length > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setError(null);
    try {
      await onSubmit({
        previewId:    previews[0].id,
        ticketKeys:   previews.map((p) => p.ticketKey),
        operatorNote: note.trim(),
        priority,
        environment,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Section header */}
      <div style={{ borderLeft: "3px solid var(--cds-interactive)", paddingLeft: 12 }}>
        <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--cds-text-primary)", margin: 0 }}>
          Submit for Approval — {environment === "PROD" ? "PRODUCTION" : "PRE-PROD"}
        </h3>
        <p style={{ fontSize: 12, color: "var(--cds-text-secondary)", marginTop: 4 }}>
          Eksekusi ke <strong>{environment}</strong> memerlukan persetujuan APPROVER/ADMIN.
          Approver akan mereview isi script dan justification note sebelum memberikan izin.
          Anda tidak bisa menyetujui request sendiri.
        </p>
      </div>

      {/* Tickets summary */}
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <label style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
          Tickets in this request
        </label>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {previews.map((p) => (
            <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 600, color: "var(--cds-interactive)" }}>
                {p.ticketKey}
              </span>
              <Badge variant={p.status === "reviewed" ? "green" : "yellow"}>
                {p.status}
              </Badge>
            </div>
          ))}
        </div>
        {!allReviewed && (
          <p style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--cds-support-warning)", marginTop: 4 }}>
            All scripts must be marked as reviewed before submitting.
          </p>
        )}
      </div>

      {/* Priority */}
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <label
          htmlFor="approval-priority"
          style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}
        >
          Priority
        </label>
        <Select
          options={PRIORITY_OPTIONS}
          value={priority}
          onChange={(v) => setPriority(v as ApprovalPriority)}
          ariaLabel="Approval priority"
          width={280}
        />
      </div>

      {/* Operator note */}
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <label
          htmlFor="operator-note"
          style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}
        >
          Justification Note{" "}
          <span style={{ color: "var(--cds-support-error)" }}>*</span>
        </label>
        <textarea
          id="operator-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Explain why this script needs to be executed, the business context, and any relevant PCR reference numbers…"
          rows={4}
          required
          style={{
            width: "100%",
            padding: "10px 12px",
            fontFamily: "var(--font-sans)",
            fontSize: 13,
            color: "var(--cds-text-primary)",
            background: "var(--cds-layer-01)",
            border: "none",
            borderBottom: `1px solid ${noteValid ? "var(--cds-support-success)" : "var(--cds-border-strong)"}`,
            resize: "vertical",
            outline: "none",
            lineHeight: 1.6,
          }}
        />
        <p style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: note.length < MIN_REVIEW_NOTE_LENGTH ? "var(--cds-text-placeholder)" : "var(--cds-support-success)" }}>
          {note.trim().length} / {MIN_REVIEW_NOTE_LENGTH} characters minimum
        </p>
      </div>

      {/* Error */}
      {error && (
        <div style={{
          padding: "10px 12px",
          background: "var(--cds-tag-red-bg)",
          borderLeft: "3px solid var(--cds-support-error)",
          fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-tag-red-text)",
        }}>
          {error}
        </div>
      )}

      {/* Actions */}
      <div style={{ display: "flex", gap: 8, paddingTop: 4 }}>
        <Button
          type="submit"
          variant="primary"
          loading={loading}
          disabled={!canSubmit}
        >
          Submit for Approval
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
