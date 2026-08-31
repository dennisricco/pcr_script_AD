/**
 * ApprovalQueueTable — tabular view of approval requests.
 */

import type { ApprovalRequest } from "@/types/approval.types";
import Badge from "@/components/ui/Badge";
import { formatDateTime, formatJiraKey } from "@/lib/formatters";

interface ApprovalQueueTableProps {
  approvals: ApprovalRequest[];
  total: number;
  page: number;
  pageSize: number;
}

export default function ApprovalQueueTable({
  approvals,
  total,
  page,
  pageSize,
}: ApprovalQueueTableProps) {
  if (approvals.length === 0) {
    return (
      <div style={{ padding: "48px 16px", textAlign: "center" }}>
        <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)" }}>
          No approval requests found.
        </p>
      </div>
    );
  }

  const priorityVariant: Record<string, "red" | "yellow" | "blue" | "gray"> = {
    CRITICAL: "red", HIGH: "yellow", NORMAL: "blue", LOW: "gray",
  };

  const statusVariant: Record<string, "yellow" | "green" | "red" | "gray"> = {
    PENDING: "yellow", APPROVED: "green", REJECTED: "red",
    EXPIRED: "gray", CANCELLED: "gray",
  };

  return (
    <div style={{ border: "1px solid var(--cds-border-subtle)", overflow: "hidden" }}>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "var(--cds-layer-02)", borderBottom: "1px solid var(--cds-border-strong)" }}>
              {["Tickets", "Requested By", "Priority", "Status", "Requested At", "Action"].map((h) => (
                <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-secondary)", whiteSpace: "nowrap" }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {approvals.map((req, i) => (
              <tr key={req.id}
                style={{ borderTop: i > 0 ? "1px solid var(--cds-border-subtle)" : undefined, transition: "background var(--tr-fast)" }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-01)"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = ""; }}>
                <td style={{ padding: "12px 16px" }}>
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                    {req.ticketKeys.map((k) => (
                      <span key={k} style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 600, color: "var(--cds-interactive)" }}>
                        {formatJiraKey(k)}
                      </span>
                    ))}
                  </div>
                </td>
                <td style={{ padding: "12px 16px", fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-secondary)" }}>
                  {req.requestedByName}
                </td>
                <td style={{ padding: "12px 16px" }}>
                  <Badge variant={priorityVariant[req.priority] ?? "gray"}>{req.priority}</Badge>
                </td>
                <td style={{ padding: "12px 16px" }}>
                  <Badge variant={statusVariant[req.status] ?? "gray"}>{req.status}</Badge>
                </td>
                <td style={{ padding: "12px 16px", fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)", whiteSpace: "nowrap" }}>
                  {formatDateTime(req.requestedAt)}
                </td>
                <td style={{ padding: "12px 16px" }}>
                  <a
                    href={`/approvals/${req.id}`}
                    style={{
                      fontFamily: "var(--font-mono)", fontSize: 12,
                      color: "var(--cds-interactive)", textDecoration: "none",
                      padding: "4px 10px",
                      background: "var(--cds-tag-blue-bg)",
                      border: "1px solid var(--cds-interactive)",
                      display: "inline-block",
                    }}
                  >
                    Review →
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div style={{
        padding: "10px 16px",
        borderTop: "1px solid var(--cds-border-subtle)",
        background: "var(--cds-layer-01)",
        fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)",
      }}>
        {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
      </div>
    </div>
  );
}
