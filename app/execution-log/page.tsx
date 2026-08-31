"use client";

/**
 * Execution Log page — /execution-log
 *
 * List view with per-row "View Detail" that opens inline detail panel.
 * Detail shows: per-query SQL, result, duration, Oracle error trace.
 *
 * Data source: real GET /api/execution (with fallback to mock on error).
 */

import { useState, useEffect } from "react";
import PageWrapper from "@/components/layout/PageWrapper";
import ExecutionDetailPanel from "@/components/features/execution-log/ExecutionDetailPanel";
import Badge from "@/components/ui/Badge";
import Select from "@/components/ui/Select";
import { formatDateTime } from "@/lib/formatters";
import type { ExecutionLogDetail } from "@/lib/mock/execution-log.mock";
import { PCR_ENV_LABELS } from "@/types/pcr.types";
import type { PcrEnvironment } from "@/types/pcr.types";
import { getExecutionLogs } from "@/services/execution.service";
import { apiGet } from "@/lib/api-client";

const overallVariant = {
  SUCCESS: "green", PARTIAL: "yellow", FAILED: "red", SKIPPED: "gray",
} as const;

const dbOutcomeConfig = {
  COMMITTED:      { color: "var(--cds-support-success)",  label: "Committed" },
  ROLLED_BACK:    { color: "var(--cds-support-error)",    label: "Rolled Back" },
  PARTIAL_COMMIT: { color: "var(--cds-support-warning)",  label: "Partial" },
};

const STATUS_OPTIONS = [
  { value: "",         label: "All Status" },
  { value: "SUCCESS",  label: "Success" },
  { value: "PARTIAL",  label: "Partial" },
  { value: "FAILED",   label: "Failed" },
];

const ENV_OPTIONS = [
  { value: "",         label: "All Envs" },
  { value: "TEST_1",   label: "Test 1" },
  { value: "TEST_2",   label: "Test 2" },
  { value: "TEST_3",   label: "Test 3" },
  { value: "PRE_PROD", label: "Pre-Prod" },
  { value: "PROD",     label: "Production" },
];

// Summary stats
function deriveSummary(logs: ExecutionLogDetail[]) {
  return {
    total:   logs.length,
    success: logs.filter((l) => l.overallStatus === "SUCCESS").length,
    partial: logs.filter((l) => l.overallStatus === "PARTIAL").length,
    failed:  logs.filter((l) => l.overallStatus === "FAILED").length,
    rows:    logs.reduce((sum, l) => sum + l.totalRowsAffected, 0),
  };
}

export default function ExecutionLogPage() {
  const [selectedLog, setSelectedLog] = useState<ExecutionLogDetail | null>(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [envFilter,    setEnvFilter]    = useState("");
  const [search,       setSearch]       = useState("");
  const [logs,         setLogs]         = useState<ExecutionLogDetail[]>([]);
  const [apiError,     setApiError]     = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  async function handleSelectLog(id: string) {
    setLoadingDetail(true);
    try {
      const fullLog = await apiGet<ExecutionLogDetail>(`/execution/${id}`);
      setSelectedLog(fullLog);
    } catch (e) {
      alert("Failed to load execution details.");
    } finally {
      setLoadingDetail(false);
    }
  }

  // Fetch from real API
  useEffect(() => {
    async function fetchLogs() {
      try {
        const result = await getExecutionLogs({ pageSize: 100 });
        setLogs((result.data ?? []) as unknown as ExecutionLogDetail[]);
      } catch {
        setApiError("Tidak dapat terhubung ke server.");
      }
    }
    fetchLogs();
  }, []);

  const filtered = logs.filter((log) => {
    const matchStatus = !statusFilter || log.overallStatus === statusFilter;
    const matchEnv    = !envFilter    || log.environment === envFilter;
    const matchSearch = !search ||
      log.pcrNumber.toLowerCase().includes(search.toLowerCase()) ||
      log.jiraKey.toLowerCase().includes(search.toLowerCase()) ||
      log.pcrTitle.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchEnv && matchSearch;
  });

  const summary = deriveSummary(logs);

  // Detail view
  if (selectedLog) {
    return (
      <PageWrapper>
        <ExecutionDetailPanel
          log={selectedLog}
          isAdmin={true} // In production: derive from session role
          onClose={() => setSelectedLog(null)}
        />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      {/* Header */}
      <div style={{ marginBottom: 24, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 300, color: "var(--cds-text-primary)", letterSpacing: "-0.01em" }}>
            Execution Log
          </h2>
          <p style={{ fontSize: 13, color: "var(--cds-text-secondary)", marginTop: 3 }}>
            Oracle DB commit history. Click any row to view full execution detail and error trace.
          </p>
        </div>
        {/* API error banner */}
        {apiError && (
          <div style={{ padding: "6px 12px", background: "var(--cds-layer-02)", borderLeft: "3px solid var(--cds-support-warning)", marginBottom: 12 }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)" }}>⚠ {apiError}</span>
          </div>
        )}
        <div style={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
          <input
            type="search"
            placeholder="Search PCR, JIRA…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              height: 32, padding: "0 12px", width: 180,
              background: "var(--cds-layer-01)", border: "none",
              borderBottom: "1px solid var(--cds-border-strong)",
              color: "var(--cds-text-primary)", fontFamily: "var(--font-sans)", fontSize: 13, outline: "none",
            }}
          />
          <Select options={STATUS_OPTIONS} value={statusFilter} onChange={setStatusFilter} width={130} ariaLabel="Filter by status" />
          <Select options={ENV_OPTIONS}    value={envFilter}    onChange={setEnvFilter}    width={130} ariaLabel="Filter by environment" />
        </div>
      </div>

      {/* Summary tiles */}
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(5, 1fr)",
        border: "1px solid var(--cds-border-subtle)",
        marginBottom: 20, overflow: "hidden",
      }}>
        {[
          { label: "Total Runs",    value: summary.total,   color: "var(--cds-text-primary)" },
          { label: "Success",       value: summary.success, color: "var(--cds-support-success)" },
          { label: "Partial",       value: summary.partial, color: "var(--cds-support-warning)" },
          { label: "Failed",        value: summary.failed,  color: "var(--cds-support-error)" },
          { label: "Rows Affected", value: summary.rows,    color: "var(--cds-interactive)" },
        ].map((tile, i) => (
          <div key={tile.label} style={{
            background: "var(--cds-layer-01)", padding: "12px 16px 14px",
            borderRight: i < 4 ? "1px solid var(--cds-border-subtle)" : undefined,
          }}>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 9, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", marginBottom: 6 }}>
              {tile.label}
            </p>
            <p style={{ fontSize: 28, fontWeight: 300, letterSpacing: "-0.03em", color: tile.color, margin: 0, lineHeight: 1 }}>
              {tile.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div style={{ padding: "48px 16px", textAlign: "center" }}>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)" }}>
            No execution records match the current filters.
          </p>
        </div>
      ) : (
        <div style={{ border: "1px solid var(--cds-border-subtle)", overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 780 }}>
              <thead>
                <tr style={{ background: "var(--cds-layer-02)", borderBottom: "1px solid var(--cds-border-strong)" }}>
                  {["PCR / JIRA", "Environment", "Status", "DB Outcome", "Rows", "Executed By", "Time", ""].map((h) => (
                    <th key={h} style={{
                      padding: "9px 14px", textAlign: "left",
                      fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600,
                      letterSpacing: "0.07em", textTransform: "uppercase",
                      color: "var(--cds-text-secondary)", whiteSpace: "nowrap",
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((log, i) => {
                  const envLabel = PCR_ENV_LABELS[log.environment as PcrEnvironment] ?? log.environment;
                  // Provide a fallback outcome if dbOutcome is null/undefined or not in config
                  const outcome  = (log.dbOutcome && dbOutcomeConfig[log.dbOutcome as keyof typeof dbOutcomeConfig]) 
                                   || { color: "var(--cds-text-placeholder)", label: log.dbOutcome || "-" };

                  return (
                    <tr
                      key={log.id}
                      style={{ borderTop: i > 0 ? "1px solid var(--cds-border-subtle)" : undefined, transition: "background var(--tr-fast)", cursor: loadingDetail ? "wait" : "pointer", opacity: loadingDetail ? 0.7 : 1 }}
                      onClick={() => !loadingDetail && handleSelectLog(log.id)}
                      onMouseEnter={(e) => { if (!loadingDetail) (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-01)"; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = ""; }}
                    >
                      {/* PCR / JIRA */}
                      <td style={{ padding: "10px 14px" }}>
                        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: "var(--cds-interactive)", marginBottom: 2 }}>
                          {log.pcrNumber}
                        </div>
                        <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
                          {log.jiraKey}
                        </div>
                        <div style={{ fontSize: 11, color: "var(--cds-text-secondary)", maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginTop: 2 }}>
                          {log.pcrTitle}
                        </div>
                      </td>

                      {/* Environment */}
                      <td style={{ padding: "10px 14px" }}>
                        <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)" }}>
                          {envLabel}
                        </span>
                      </td>

                      {/* Status */}
                      <td style={{ padding: "10px 14px" }}>
                        <Badge variant={overallVariant[log.overallStatus]} dot>
                          {log.overallStatus}
                        </Badge>
                      </td>

                      {/* DB Outcome */}
                      <td style={{ padding: "10px 14px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                          <span style={{ width: 6, height: 6, borderRadius: "50%", background: outcome.color, flexShrink: 0 }} />
                          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: outcome.color, fontWeight: 500 }}>
                            {outcome.label}
                          </span>
                        </div>
                      </td>

                      {/* Rows */}
                      <td style={{ padding: "10px 14px", fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)" }}>
                        {log.totalRowsAffected.toLocaleString()}
                      </td>

                      {/* Executed By */}
                      <td style={{ padding: "10px 14px", fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)", whiteSpace: "nowrap" }}>
                        @{log.executedBy}
                      </td>

                      {/* Time */}
                      <td style={{ padding: "10px 14px", fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)", whiteSpace: "nowrap" }}>
                        {formatDateTime(log.startedAt)}
                      </td>

                      {/* Action */}
                      <td style={{ padding: "10px 14px" }}>
                        <span style={{
                          fontFamily: "var(--font-mono)", fontSize: 11,
                          color: "var(--cds-interactive)",
                          padding: "3px 10px",
                          background: "var(--cds-tag-blue-bg)",
                          whiteSpace: "nowrap", display: "inline-block",
                        }}>
                          Detail →
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div style={{
            padding: "10px 14px",
            borderTop: "1px solid var(--cds-border-subtle)",
            background: "var(--cds-layer-01)",
            fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)",
          }}>
            Showing {filtered.length} of {logs.length} records
          </div>
        </div>
      )}
    </PageWrapper>
  );
}
