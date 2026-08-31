"use client";

/**
 * ExecutionDetailPanel — full detail view of a single execution run.
 *
 * Shows:
 *  - Header metadata (PCR, env, status, session info)
 *  - Timeline of query executions with durations
 *  - Per-query SQL content + result + full error trace (ADMIN only)
 *  - DB outcome (COMMITTED / ROLLED_BACK / PARTIAL_COMMIT)
 */

import { useState } from "react";
import type { ExecutionLogDetail, QueryExecutionDetail } from "@/lib/mock/execution-log.mock";
import { formatDateTime } from "@/lib/formatters";
import { PCR_ENV_LABELS } from "@/types/pcr.types";
import type { PcrEnvironment } from "@/types/pcr.types";
import Badge from "@/components/ui/Badge";

const overallVariant = {
  SUCCESS: "green", PARTIAL: "yellow", FAILED: "red", SKIPPED: "gray",
} as const;

const dbOutcomeColor = {
  COMMITTED:      "var(--cds-support-success)",
  ROLLED_BACK:    "var(--cds-support-error)",
  PARTIAL_COMMIT: "var(--cds-support-warning)",
};

const dbOutcomeLabel = {
  COMMITTED:      "✓ All changes committed",
  ROLLED_BACK:    "✗ All changes rolled back",
  PARTIAL_COMMIT: "⚠ Partially committed",
};

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

interface QueryRowProps {
  query: QueryExecutionDetail;
  isAdmin: boolean;
}

function QueryRow({ query, isAdmin }: QueryRowProps) {
  const [expanded,      setExpanded]      = useState(false);
  const [showErrorFull, setShowErrorFull] = useState(false);
  const [copied,        setCopied]        = useState(false);

  const statusColor = {
    success: "var(--cds-support-success)",
    failed:  "var(--cds-support-error)",
    skipped: "var(--cds-support-warning)",
  }[query.status];

  async function copySQL() {
    await navigator.clipboard.writeText(query.sqlContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div style={{
      borderTop: "1px solid var(--cds-border-subtle)",
      borderLeft: `3px solid ${statusColor}`,
    }}>
      {/* Row header */}
      <button
        onClick={() => setExpanded((v) => !v)}
        style={{
          width: "100%", display: "flex", alignItems: "center", gap: 12,
          padding: "10px 14px",
          background: "none", border: "none", cursor: "pointer", textAlign: "left",
          transition: "background var(--tr-fast)",
        }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-hover)"; }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = ""; }}
      >
        {/* Order */}
        <span style={{
          fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700,
          padding: "1px 7px", background: "var(--cds-layer-02)",
          color: "var(--cds-text-secondary)", flexShrink: 0,
        }}>
          Q{query.order}
        </span>

        {/* Description */}
        <span style={{ fontSize: 13, color: "var(--cds-text-primary)", flex: 1 }}>
          {query.description}
        </span>

        {/* Status + metrics */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
          {query.rowsAffected !== undefined && (
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
              {query.rowsAffected.toLocaleString()} rows
            </span>
          )}
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
            {formatDuration(query.durationMs)}
          </span>
          {query.errorCode && (
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, color: statusColor }}>
              {query.errorCode}
            </span>
          )}
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, color: statusColor, textTransform: "uppercase" }}>
            {query.status}
          </span>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}
            style={{ width: 13, height: 13, color: "var(--cds-text-placeholder)", transform: expanded ? "rotate(180deg)" : "none", transition: "transform var(--tr-fast)" }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
          </svg>
        </div>
      </button>

      {/* Expanded content */}
      {expanded && (
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          {/* SQL */}
          <div style={{ background: "#1e1e2e", position: "relative" }}>
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "6px 14px",
              borderBottom: "1px solid rgba(255,255,255,0.06)",
            }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "#888", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                SQL
              </span>
              <button onClick={copySQL} style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: copied ? "var(--cds-support-success)" : "#4fc3f7", background: "none", border: "none", cursor: "pointer" }}>
                {copied ? "✓ Copied" : "Copy"}
              </button>
            </div>
            <pre style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "#cdd6f4", padding: "12px 16px", margin: 0, whiteSpace: "pre-wrap", lineHeight: 1.65 }}>
              {query.sqlContent}
            </pre>
          </div>

          {/* Timing */}
          <div style={{
            display: "grid", gridTemplateColumns: "1fr 1fr 1fr",
            background: "var(--cds-layer-02)",
            borderTop: "1px solid var(--cds-border-subtle)",
          }}>
            {[
              { label: "Started",  value: formatDateTime(query.startedAt) },
              { label: "Finished", value: formatDateTime(query.finishedAt) },
              { label: "Duration", value: formatDuration(query.durationMs) },
            ].map((item, i) => (
              <div key={item.label} style={{ padding: "8px 14px", borderRight: i < 2 ? "1px solid var(--cds-border-subtle)" : undefined }}>
                <p style={{ fontFamily: "var(--font-mono)", fontSize: 9, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", marginBottom: 3 }}>
                  {item.label}
                </p>
                <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)", margin: 0 }}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {/* Error detail */}
          {query.errorDetail && (
            <div style={{
              borderTop: "1px solid rgba(218,30,40,0.3)",
              background: "var(--cds-tag-red-bg)",
            }}>
              <button
                onClick={() => setShowErrorFull((v) => !v)}
                style={{
                  width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "8px 14px",
                  background: "none", border: "none", cursor: "pointer", textAlign: "left",
                }}
              >
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, color: "var(--cds-support-error)" }}>
                  {query.errorCode} — Error Detail
                </span>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-tag-red-text)" }}>
                  {showErrorFull ? "▲ hide" : "▼ show full trace"}
                </span>
              </button>

              {showErrorFull && (
                <pre style={{
                  fontFamily: "var(--font-mono)", fontSize: 11,
                  color: "var(--cds-tag-red-text)",
                  padding: "0 14px 12px",
                  margin: 0, whiteSpace: "pre-wrap", lineHeight: 1.65,
                  background: "rgba(218,30,40,0.06)",
                }}>
                  {isAdmin
                    ? query.errorDetail
                    : query.errorDetail.split("\n").slice(0, 3).join("\n") + "\n  [Full trace visible to ADMIN only]"}
                </pre>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface ExecutionDetailPanelProps {
  log: ExecutionLogDetail;
  isAdmin?: boolean;
  onClose: () => void;
}

export default function ExecutionDetailPanel({
  log, isAdmin = false, onClose,
}: ExecutionDetailPanelProps) {
  const envLabel = PCR_ENV_LABELS[log.environment as PcrEnvironment] ?? log.environment;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Back button */}
      <button
        onClick={onClose}
        style={{ alignSelf: "flex-start", fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-interactive)", background: "none", border: "none", cursor: "pointer", padding: 0 }}
      >
        ← Back to Execution Log
      </button>

      {/* Header card */}
      <div style={{ border: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-01)", overflow: "hidden" }}>
        {/* Title row */}
        <div style={{
          padding: "14px 20px",
          background: "var(--cds-layer-02)",
          borderBottom: "1px solid var(--cds-border-subtle)",
          display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap",
        }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 700, color: "var(--cds-interactive)" }}>
                {log.pcrNumber}
              </span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
                {log.jiraKey}
              </span>
              <Badge variant={overallVariant[log.overallStatus]} dot>
                {log.overallStatus}
              </Badge>
            </div>
            <p style={{ fontSize: 14, fontWeight: 500, color: "var(--cds-text-primary)", margin: 0 }}>
              {log.pcrTitle}
            </p>
          </div>

          {/* DB outcome */}
          <div style={{
            padding: "8px 14px",
            background: `${dbOutcomeColor[log.dbOutcome]}18`,
            borderLeft: `3px solid ${dbOutcomeColor[log.dbOutcome]}`,
            display: "flex", flexDirection: "column", gap: 2,
          }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 600, color: dbOutcomeColor[log.dbOutcome] }}>
              {dbOutcomeLabel[log.dbOutcome]}
            </span>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
              {log.totalRowsAffected.toLocaleString()} total rows affected
            </span>
          </div>
        </div>

        {/* Meta grid */}
        <div style={{
          display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
          gap: 1, background: "var(--cds-border-subtle)",
        }}>
          {[
            { label: "Environment",  value: envLabel },
            { label: "Executed By",  value: `@${log.executedBy} (${log.executedByRole})` },
            { label: "Approved By",  value: log.approvedBy ? `@${log.approvedBy}` : "—" },
            { label: "Started",      value: formatDateTime(log.startedAt) },
            { label: "Duration",     value: formatDuration(log.totalDurationMs) },
            { label: "Oracle SID",   value: log.oracleSessionId ?? "—" },
          ].map((item) => (
            <div key={item.label} style={{ background: "var(--cds-layer-01)", padding: "10px 14px" }}>
              <p style={{ fontFamily: "var(--font-mono)", fontSize: 9, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", marginBottom: 4 }}>
                {item.label}
              </p>
              <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-primary)", margin: 0 }}>
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Query execution detail */}
      <div>
        <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", marginBottom: 8 }}>
          Query Execution ({log.queries.length} {log.queries.length === 1 ? "query" : "queries"})
        </p>

        <div style={{ border: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-01)", overflow: "hidden" }}>
          {/* Table header */}
          <div style={{
            display: "grid", gridTemplateColumns: "48px 1fr 100px 80px 120px",
            padding: "8px 14px",
            background: "var(--cds-layer-02)",
            borderBottom: "1px solid var(--cds-border-strong)",
          }}>
            {["#", "Description", "Status", "Rows", "Duration"].map((h) => (
              <span key={h} style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-secondary)" }}>
                {h}
              </span>
            ))}
          </div>

          {/* Query rows */}
          {log.queries.map((query) => (
            <QueryRow key={query.order} query={query} isAdmin={isAdmin} />
          ))}
        </div>
      </div>

      {/* Admin info banner */}
      {!isAdmin && log.queries.some((q) => q.errorDetail) && (
        <div style={{
          padding: "10px 14px",
          background: "var(--cds-layer-02)",
          border: "1px solid var(--cds-border-subtle)",
          fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)",
        }}>
          Full Oracle error stack trace is visible to ADMIN role only.
        </div>
      )}
    </div>
  );
}
