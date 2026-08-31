import type { ExecutionLog } from "@/types/execution.types";
import DataTable, { type Column } from "@/components/ui/DataTable";
import { ExecutionResultBadge } from "@/components/ui/Badge";
import { formatDateTime, formatJiraKey, truncate } from "@/lib/formatters";

const columns: Column<ExecutionLog>[] = [
  {
    key: "ticketKey", header: "Ticket", width: 100,
    render: (row) => (
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 600, color: "var(--cds-interactive)" }}>
        {formatJiraKey(row.ticketKey)}
      </span>
    ),
  },
  {
    key: "ticketSummary", header: "Summary",
    render: (row) => (
      <span style={{ display: "block", maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13, color: "var(--cds-text-primary)" }} title={row.ticketSummary}>
        {truncate(row.ticketSummary, 55)}
      </span>
    ),
  },
  {
    key: "executionResult", header: "Result", width: 110,
    render: (row) => <ExecutionResultBadge result={row.executionResult} />,
  },
  {
    key: "rowsAffected", header: "Rows", width: 80,
    render: (row) => (
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-secondary)" }}>
        {row.rowsAffected ?? "—"}
      </span>
    ),
  },
  {
    key: "committedToDbAt", header: "Committed to DB", width: 160,
    render: (row) => (
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
        {formatDateTime(row.committedToDbAt)}
      </span>
    ),
  },
  {
    key: "executedBy", header: "Executed By", width: 130,
    render: (row) => (
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)" }}>
        {row.executedBy ?? "—"}
      </span>
    ),
  },
  {
    key: "errorMessage", header: "Error",
    render: (row) => row.errorMessage ? (
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-support-error)", maxWidth: 200, display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={row.errorMessage}>
        {row.errorMessage}
      </span>
    ) : (
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>—</span>
    ),
  },
  {
    key: "queryLog", header: "Query Log", width: 90,
    render: (row) => (
      <a
        href={`/audit/ticket/${encodeURIComponent(row.ticketKey)}`}
        style={{
          fontFamily: "var(--font-mono)", fontSize: 11,
          color: "var(--cds-interactive)", textDecoration: "none",
          padding: "3px 8px",
          background: "var(--cds-tag-blue-bg)",
          display: "inline-block",
          whiteSpace: "nowrap",
        }}
      >
        View Log →
      </a>
    ),
  },
];

export default function ExecutionLogTable({ logs }: { logs: ExecutionLog[] }) {
  return (
    <DataTable columns={columns} data={logs} keyExtractor={(row) => row.id}
      emptyMessage="No execution records match the current filters." />
  );
}
