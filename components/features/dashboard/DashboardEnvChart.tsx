/**
 * DashboardEnvChart — horizontal bar chart showing PCR completion per environment.
 */

export interface EnvData {
  env: string;
  done: number;
  total: number;
}

export default function DashboardEnvChart({ data }: { data: EnvData[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "14px 16px" }}>
      {data.map((item) => {
        const pct  = Math.round((item.done / item.total) * 100);
        const isLast = item.env === "Production";
        return (
          <div key={item.env} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-secondary)" }}>
                {item.env}
              </span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: isLast ? "var(--cds-support-success)" : "var(--cds-text-placeholder)" }}>
                {item.done}/{item.total}
              </span>
            </div>
            <div style={{
              height: 6,
              background: "var(--cds-layer-02)",
              overflow: "hidden",
            }}>
              <div style={{
                height: "100%",
                width: `${pct}%`,
                background: isLast
                  ? "var(--cds-support-success)"
                  : pct >= 75 ? "var(--cds-interactive)"
                  : pct >= 40 ? "var(--cds-support-warning)"
                  : "var(--cds-border-strong)",
                transition: "width 400ms ease",
              }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
