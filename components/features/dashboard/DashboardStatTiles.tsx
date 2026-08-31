/**
 * DashboardStatTiles — 4 stat tiles showing key PCR metrics.
 */

export interface DashboardSummary {
  totalActive: number;
  totalActiveDelta?: number;
  pendingApproval: number;
  prodToday: number;
  overdue: number;
  completedThisMonth: number;
}

interface TileProps {
  label: string;
  value: number;
  sub?: string;
  accent?: string;
  delta?: number;
}

function StatTile({ label, value, sub, accent = "var(--cds-text-primary)", delta }: TileProps) {
  return (
    <div style={{
      background: "var(--cds-layer-01)",
      padding: "16px 20px 18px",
      borderRight: "1px solid var(--cds-border-subtle)",
      display: "flex", flexDirection: "column", gap: 6,
    }}>
      <p style={{
        fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600,
        letterSpacing: "0.08em", textTransform: "uppercase",
        color: "var(--cds-text-placeholder)", margin: 0,
      }}>
        {label}
      </p>
      <p style={{
        fontSize: 36, fontWeight: 300, letterSpacing: "-0.03em",
        color: accent, margin: 0, lineHeight: 1,
      }}>
        {value.toLocaleString()}
      </p>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 2 }}>
        {sub && (
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
            {sub}
          </span>
        )}
        {delta !== undefined && delta !== 0 && (
          <span style={{
            fontFamily: "var(--font-mono)", fontSize: 10,
            color: delta > 0 ? "var(--cds-support-success)" : "var(--cds-support-error)",
          }}>
            {delta > 0 ? `+${delta}` : delta} this month
          </span>
        )}
      </div>
    </div>
  );
}

export default function DashboardStatTiles({ summary }: { summary: DashboardSummary }) {
  return (
    <div style={{
      display: "grid", gridTemplateColumns: "repeat(4, 1fr)",
      border: "1px solid var(--cds-border-subtle)",
      overflow: "hidden",
    }}>
      <StatTile
        label="Total Active PCR"
        value={summary.totalActive}
        sub={`${summary.completedThisMonth} completed this month`}
        delta={summary.totalActiveDelta}
      />
      <StatTile
        label="Pending Approval"
        value={summary.pendingApproval}
        sub="awaiting reviewer"
        accent={summary.pendingApproval > 0 ? "var(--cds-support-warning)" : "var(--cds-text-primary)"}
      />
      <StatTile
        label="PROD Executed Today"
        value={summary.prodToday}
        sub="committed to Oracle DB"
        accent="var(--cds-support-success)"
      />
      <StatTile
        label="Overdue"
        value={summary.overdue}
        sub="past target prod date"
        accent={summary.overdue > 0 ? "var(--cds-support-error)" : "var(--cds-text-primary)"}
      />
    </div>
  );
}
