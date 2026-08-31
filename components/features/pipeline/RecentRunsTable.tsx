/**
 * RecentRunsTable — last few execution runs shown below the execution panel.
 */

import type { ExecutionLogDetail } from "@/lib/mock/execution-log.mock";
import { formatDateTime } from "@/lib/formatters";
import { PCR_ENV_LABELS } from "@/types/pcr.types";
import type { PcrEnvironment } from "@/types/pcr.types";

const statusStyle: Record<string, { color: string; label: string }> = {
  QUEUED:  { color: "var(--cds-text-placeholder)", label: "Queued" },
  RUNNING: { color: "var(--cds-interactive)",      label: "Running" },
  SUCCESS: { color: "var(--cds-support-success)",  label: "Success" },
  PARTIAL: { color: "var(--cds-support-warning)",  label: "Partial" },
  FAILED:  { color: "var(--cds-support-error)",    label: "Failed" },
  SKIPPED: { color: "var(--cds-text-placeholder)", label: "Skipped" },
};

export default function RecentRunsTable({ runs }: { runs: ExecutionLogDetail[] }) {
  if (runs.length === 0) return null;

  return (
    <div style={{ border: "1px solid var(--cds-border-subtle)", overflow: "hidden" }}>
      <div style={{
        padding: "10px 16px",
        background: "var(--cds-layer-02)",
        borderBottom: "1px solid var(--cds-border-subtle)",
      }}>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--cds-text-secondary)" }}>
          Recent Runs
        </span>
      </div>

      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 600 }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--cds-border-strong)" }}>
              {["PCR", "Environment", "Status", "Rows", "Executed By", "Time"].map((h) => (
                <th key={h} style={{
                  padding: "8px 14px", textAlign: "left",
                  fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600,
                  letterSpacing: "0.07em", textTransform: "uppercase",
                  color: "var(--cds-text-secondary)", whiteSpace: "nowrap",
                  background: "var(--cds-layer-01)",
                }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {runs.map((run, i) => {
              // fallback if status isn't found
              const ss = statusStyle[run.overallStatus] || { color: "var(--cds-text-placeholder)", label: run.overallStatus || "Unknown" };
              return (
                <tr key={run.id} style={{ borderTop: i > 0 ? "1px solid var(--cds-border-subtle)" : undefined }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-01)"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = ""; }}>
                  <td style={{ padding: "9px 14px" }}>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: "var(--cds-interactive)" }}>{run.pcrNumber}</div>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>{run.jiraKey}</div>
                  </td>
                  <td style={{ padding: "9px 14px" }}>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)" }}>
                      {PCR_ENV_LABELS[run.environment as PcrEnvironment] ?? run.environment}
                    </span>
                  </td>
                  <td style={{ padding: "9px 14px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                      <span style={{ width: 7, height: 7, borderRadius: "50%", background: ss.color, flexShrink: 0 }} />
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: ss.color, fontWeight: 500 }}>{ss.label}</span>
                    </div>
                    {run.overallStatus === "FAILED" && run.queries?.[0]?.errorDetail && (
                      <p style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--cds-support-error)", margin: "2px 0 0", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {run.queries[0].errorDetail}
                      </p>
                    )}
                  </td>
                  <td style={{ padding: "9px 14px", fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)" }}>
                    {run.totalRowsAffected ?? "—"}
                  </td>
                  <td style={{ padding: "9px 14px", fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)" }}>
                    @{run.executedBy}
                  </td>
                  <td style={{ padding: "9px 14px", fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)", whiteSpace: "nowrap" }}>
                    {formatDateTime(run.startedAt)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
