import type { ExecutionLog } from "@/types/execution.types";

function StatTile({ label, value, color = "var(--cds-text-primary)" }: { label: string; value: number; color?: string }) {
  return (
    <div style={{ background: "var(--cds-layer-01)", padding: "18px 20px 20px", borderRight: "1px solid var(--cds-border-subtle)" }}>
      <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", marginBottom: 10 }}>
        {label}
      </p>
      <p style={{ fontSize: 32, fontWeight: 300, lineHeight: 1, letterSpacing: "-0.03em", color }}>
        {value.toLocaleString()}
      </p>
    </div>
  );
}

export default function ExecutionLogSummary({ logs, total }: { logs: ExecutionLog[]; total: number }) {
  const success = logs.filter((l) => l.executionResult === "SUCCESS").length;
  const failed  = logs.filter((l) => l.executionResult === "FAILED").length;
  const partial = logs.filter((l) => l.executionResult === "PARTIAL").length;
  const skipped = logs.filter((l) => l.executionResult === "SKIPPED").length;

  return (
    <div style={{
      display: "grid", gridTemplateColumns: "repeat(5, 1fr)",
      border: "1px solid var(--cds-border-subtle)",
      marginBottom: 24, overflow: "hidden",
    }}>
      <StatTile label="Total"   value={total} />
      <StatTile label="Success" value={success} color="var(--cds-support-success)" />
      <StatTile label="Partial" value={partial} color="var(--cds-support-warning)" />
      <StatTile label="Failed"  value={failed}  color="var(--cds-support-error)" />
      <StatTile label="Skipped" value={skipped} color="var(--cds-text-placeholder)" />
    </div>
  );
}
