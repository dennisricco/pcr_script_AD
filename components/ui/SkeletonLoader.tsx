interface SkeletonProps { style?: React.CSSProperties; }

export function Skeleton({ style }: SkeletonProps) {
  return (
    <div aria-hidden="true" className="animate-pulse" style={{
      background: "var(--cds-layer-02)",
      ...style,
    }} />
  );
}

export function SkeletonTableRow({ cols = 5 }: { cols?: number }) {
  return (
    <tr aria-hidden="true">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} style={{ padding: "11px 16px" }}>
          <Skeleton style={{ height: 14, width: "100%" }} />
        </td>
      ))}
    </tr>
  );
}

export function SkeletonTable({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return <>{Array.from({ length: rows }).map((_, i) => <SkeletonTableRow key={i} cols={cols} />)}</>;
}

export function SkeletonCard() {
  return (
    <div aria-hidden="true" style={{
      border: "1px solid var(--cds-border-subtle)",
      background: "var(--cds-layer-01)", padding: 16,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
        <Skeleton style={{ height: 12, width: 80 }} />
        <Skeleton style={{ height: 18, width: 60 }} />
      </div>
      <Skeleton style={{ height: 13, width: "100%", marginBottom: 6 }} />
      <Skeleton style={{ height: 13, width: "70%" }} />
      <div style={{ display: "flex", gap: 6, marginTop: 14 }}>
        <Skeleton style={{ height: 18, width: 55 }} />
        <Skeleton style={{ height: 18, width: 70 }} />
      </div>
    </div>
  );
}
