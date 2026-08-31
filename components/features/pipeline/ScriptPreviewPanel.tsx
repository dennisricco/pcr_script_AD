"use client";

/**
 * ScriptPreviewPanel — read-only display of a generated SQL/PL-SQL script.
 *
 * This is the most security-critical UI component in the system. It presents
 * the exact script content that will be executed against Oracle DB. The design
 * deliberately makes the content easy to read and impossible to edit, while
 * surfacing warnings and metadata that help the reviewer make an informed decision.
 *
 * The "Mark as Reviewed" button is only enabled when the user has scrolled to
 * the bottom of the script, ensuring they have at least scrolled through it.
 */

import { useState, useRef, useCallback } from "react";
import type { ScriptPreview } from "@/types/script.types";
import { formatDateTime } from "@/lib/formatters";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";

interface ScriptPreviewPanelProps {
  preview: ScriptPreview;
  onMarkReviewed?: (previewId: string) => Promise<void>;
  /** If true, the mark-reviewed button is hidden (approver view is read-only). */
  readOnly?: boolean;
}

export default function ScriptPreviewPanel({
  preview,
  onMarkReviewed,
  readOnly = false,
}: ScriptPreviewPanelProps) {
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [isMarking, setIsMarking] = useState(false);
  const [copied, setCopied] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop <= el.clientHeight + 40;
    if (atBottom) setHasScrolledToBottom(true);
  }, []);

  async function handleMarkReviewed() {
    if (!onMarkReviewed) return;
    setIsMarking(true);
    try {
      await onMarkReviewed(preview.id);
    } finally {
      setIsMarking(false);
    }
  }

  async function handleCopyHash() {
    await navigator.clipboard.writeText(preview.scriptHash);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const isReviewed = preview.status === "reviewed" || preview.status === "submitted"
    || preview.status === "approved" || preview.status === "executed";

  const statusVariant = {
    generating: "gray",
    ready:      "blue",
    reviewed:   "yellow",
    submitted:  "yellow",
    approved:   "green",
    rejected:   "red",
    executed:   "green",
    expired:    "gray",
  } as const;

  return (
    <div style={{
      border: "1px solid var(--cds-border-subtle)",
      background: "var(--cds-layer-01)",
      display: "flex",
      flexDirection: "column",
      gap: 0,
      overflow: "hidden",
    }}>
      {/* Panel header */}
      <div style={{
        padding: "12px 16px",
        borderBottom: "1px solid var(--cds-border-subtle)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 12,
        background: "var(--cds-layer-02)",
      }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 600, color: "var(--cds-interactive)" }}>
              {preview.ticketKey}
            </span>
            <Badge variant={statusVariant[preview.status]}>
              {preview.status.toUpperCase()}
            </Badge>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
              v{preview.version}
            </span>
          </div>
          <p style={{ fontSize: 12, color: "var(--cds-text-secondary)", margin: 0 }}>
            {preview.ticketSummary}
          </p>
        </div>

        {/* Metadata chips */}
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0, flexWrap: "wrap" }}>
          <MetaChip label="Lines" value={String(preview.lineCount)} />
          {preview.estimatedRowsAffected !== undefined && (
            <MetaChip
              label="Est. Rows"
              value={preview.estimatedRowsAffected.toLocaleString()}
              alert={preview.estimatedRowsAffected > 1000}
            />
          )}
          <MetaChip label="Generated" value={formatDateTime(preview.generatedAt)} />
        </div>
      </div>

      {/* Warnings */}
      {preview.warnings && preview.warnings.length > 0 && (
        <div style={{
          padding: "10px 16px",
          background: "var(--cds-tag-yellow-bg)",
          borderBottom: "1px solid var(--cds-border-subtle)",
          display: "flex",
          flexDirection: "column",
          gap: 4,
        }}>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, color: "var(--cds-support-warning)", letterSpacing: "0.05em" }}>
            ⚠ BACKEND WARNINGS
          </p>
          {preview.warnings.map((w, i) => (
            <p key={i} style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-tag-yellow-text)", margin: 0 }}>
              {w}
            </p>
          ))}
        </div>
      )}

      {/* Script content */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        style={{
          overflowY: "auto",
          maxHeight: 400,
          background: "#1e1e2e",
          padding: "16px 20px",
          position: "relative",
        }}
        tabIndex={0}
        aria-label="Script content — scroll to review"
        role="region"
      >
        <pre style={{
          fontFamily: "var(--font-mono)",
          fontSize: 12,
          lineHeight: 1.65,
          color: "#cdd6f4",
          margin: 0,
          whiteSpace: "pre",
          tabSize: 2,
          userSelect: "text",
        }}>
          <code>{preview.scriptContent}</code>
        </pre>

        {/* Scroll hint overlay */}
        {!hasScrolledToBottom && !readOnly && preview.lineCount > 10 && (
          <div style={{
            position: "sticky",
            bottom: 0,
            left: 0,
            right: 0,
            height: 40,
            background: "linear-gradient(to bottom, transparent, #1e1e2e)",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            paddingBottom: 4,
            pointerEvents: "none",
          }}>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
              ↓ scroll to read full script
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{
        padding: "10px 16px",
        borderTop: "1px solid var(--cds-border-subtle)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        flexWrap: "wrap",
      }}>
        {/* Hash */}
        <button
          onClick={handleCopyHash}
          title="Click to copy script hash"
          style={{
            display: "flex", alignItems: "center", gap: 6,
            background: "none", border: "none", cursor: "pointer", padding: 0,
          }}
        >
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
            SHA-256:
          </span>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-interactive)", maxWidth: 240, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {preview.scriptHash}
          </span>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-support-success)" }}>
            {copied ? "✓ copied" : ""}
          </span>
        </button>

        {/* Mark reviewed button */}
        {!readOnly && !isReviewed && (
          <Button
            variant="primary"
            size="sm"
            onClick={handleMarkReviewed}
            loading={isMarking}
            disabled={!hasScrolledToBottom}
            title={!hasScrolledToBottom ? "Scroll to the bottom of the script first" : undefined}
          >
            {!hasScrolledToBottom ? "Scroll to Enable Review" : "Mark as Reviewed"}
          </Button>
        )}

        {isReviewed && (
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-support-success)" }}>
            ✓ Reviewed by {preview.generatedBy}
          </span>
        )}
      </div>
    </div>
  );
}

function MetaChip({
  label,
  value,
  alert = false,
}: {
  label: string;
  value: string;
  alert?: boolean;
}) {
  return (
    <div style={{
      display: "flex", flexDirection: "column", alignItems: "flex-end",
    }}>
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--cds-text-placeholder)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
        {label}
      </span>
      <span style={{
        fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600,
        color: alert ? "var(--cds-support-warning)" : "var(--cds-text-secondary)",
      }}>
        {value}
      </span>
    </div>
  );
}
