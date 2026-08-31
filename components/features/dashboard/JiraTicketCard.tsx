import type { JiraTicket } from "@/types/jira.types";
import { JiraStatusBadge, JiraPriorityBadge } from "@/components/ui/Badge";
import { formatDate, formatJiraKey } from "@/lib/formatters";

export default function JiraTicketCard({ ticket }: { ticket: JiraTicket }) {
  return (
    <article style={{
      border: "1px solid var(--cds-border-subtle)",
      borderLeft: "3px solid var(--cds-border-subtle)",
      background: "var(--cds-layer-01)",
      padding: "14px 16px",
      display: "flex", flexDirection: "column", gap: 10,
      transition: "border-color var(--tr-fast), background var(--tr-fast)",
    }}
    onMouseEnter={(e) => {
      const el = e.currentTarget as HTMLElement;
      el.style.borderLeftColor = "var(--cds-interactive)";
      el.style.background = "var(--cds-layer-hover)";
    }}
    onMouseLeave={(e) => {
      const el = e.currentTarget as HTMLElement;
      el.style.borderLeftColor = "var(--cds-border-subtle)";
      el.style.background = "var(--cds-layer-01)";
    }}>
      {/* Key + status */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 600, color: "var(--cds-interactive)" }}>
          {formatJiraKey(ticket.key)}
        </span>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          {ticket.isExported && (
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-support-success)" }}>
              ✓ exported
            </span>
          )}
          <JiraStatusBadge status={ticket.status} />
        </div>
      </div>

      {/* Summary */}
      <p style={{
        fontSize: 13, color: "var(--cds-text-primary)", lineHeight: 1.45,
        display: "-webkit-box", WebkitLineClamp: 2,
        WebkitBoxOrient: "vertical", overflow: "hidden", margin: 0,
      }}>
        {ticket.summary}
      </p>

      {/* Meta */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <JiraPriorityBadge priority={ticket.priority} />
        {ticket.assignee && (
          <span style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--cds-text-placeholder)" }}>
            @{ticket.assignee.displayName}
          </span>
        )}
        {ticket.dueDate && (
          <span style={{ marginLeft: "auto", fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--cds-text-placeholder)" }}>
            due {formatDate(ticket.dueDate)}
          </span>
        )}
      </div>
    </article>
  );
}
