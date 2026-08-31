/**
 * DashboardUrgentPcr — PCRs that need immediate attention.
 */

import Link from "next/link";

export interface UrgentPcr {
  id: string;
  pcrNumber: string;
  title: string;
  jiraKey?: string;
  urgencyReason: "approved_not_prod" | "pending_too_long" | "overdue";
  daysSince: number;
  assignee: string;
  envsCompleted: number;
  envsTotal: number;
}

const reasonConfig = {
  approved_not_prod: {
    label: "Approved — awaiting PROD",
    color: "var(--cds-support-warning)",
    bg:    "var(--cds-tag-yellow-bg)",
  },
  pending_too_long: {
    label: "Pending validation too long",
    color: "var(--cds-support-error)",
    bg:    "var(--cds-tag-red-bg)",
  },
  overdue: {
    label: "Past target prod date",
    color: "var(--cds-support-error)",
    bg:    "var(--cds-tag-red-bg)",
  },
};

export default function DashboardUrgentPcr({ items }: { items: UrgentPcr[] }) {
  if (items.length === 0) {
    return (
      <div style={{ padding: "32px 16px", textAlign: "center" }}>
        <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-support-success)" }}>
          ✓ No PCRs require immediate attention.
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
      {items.map((pcr, i) => {
        const cfg = reasonConfig[pcr.urgencyReason];
        const pct = Math.round((pcr.envsCompleted / pcr.envsTotal) * 100);

        return (
          <div
            key={pcr.id}
            style={{
              padding: "12px 16px",
              borderTop: i > 0 ? "1px solid var(--cds-border-subtle)" : undefined,
              borderLeft: `3px solid ${cfg.color}`,
              display: "flex", flexDirection: "column", gap: 8,
            }}
          >
            {/* Top row */}
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3, flexWrap: "wrap" }}>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: "var(--cds-interactive)" }}>
                    {pcr.pcrNumber}
                  </span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
                    {pcr.jiraKey}
                  </span>
                </div>
                <p style={{
                  fontSize: 12, color: "var(--cds-text-primary)", margin: 0,
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                }}>
                  {pcr.title}
                </p>
              </div>
              <Link
                href={`/pcr/${pcr.id}`}
                style={{
                  fontFamily: "var(--font-mono)", fontSize: 10,
                  color: cfg.color, textDecoration: "none",
                  padding: "3px 8px", background: cfg.bg,
                  flexShrink: 0, whiteSpace: "nowrap",
                }}
              >
                View →
              </Link>
            </div>

            {/* Reason + meta */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                color: cfg.color,
              }}>
                ⚠ {cfg.label} · {pcr.daysSince}d ago · @{pcr.assignee}
              </span>

              {/* Mini env progress */}
              <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                <div style={{ width: 60, height: 3, background: "var(--cds-layer-02)", overflow: "hidden" }}>
                  <div style={{
                    height: "100%", width: `${pct}%`,
                    background: pct === 100 ? "var(--cds-support-success)" : "var(--cds-interactive)",
                    transition: "width 300ms ease",
                  }} />
                </div>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--cds-text-placeholder)" }}>
                  {pcr.envsCompleted}/{pcr.envsTotal}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
