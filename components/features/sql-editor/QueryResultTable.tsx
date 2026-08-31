"use client";

interface QueryResultTableProps {
  columns: string[];
  rows: unknown[][];
  rowCount: number;
  rowsAffected: number | null;
  durationMs: number;
  truncated: boolean;
  mode?: 'selection' | 'statement' | 'all';
}

export default function QueryResultTable({
  columns,
  rows,
  rowCount,
  rowsAffected,
  durationMs,
  truncated,
  mode,
}: QueryResultTableProps) {
  const isSelect = columns.length > 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      {/* Result Meta Bar */}
      <div style={{
        padding: "6px 14px",
        background: "var(--cds-layer-02)",
        borderBottom: "1px solid var(--cds-border-subtle)",
        display: "flex", alignItems: "center", gap: 16,
        flexShrink: 0,
      }}>
        {isSelect ? (
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-support-success)", fontWeight: 600 }}>
            ✓ {rowCount} row{rowCount !== 1 ? "s" : ""} returned
          </span>
        ) : (
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-support-success)", fontWeight: 600 }}>
            ✓ {rowsAffected ?? 0} row{(rowsAffected ?? 0) !== 1 ? "s" : ""} affected
            {" "}
            <span style={{ color: "var(--cds-tag-yellow-text)", fontWeight: 400 }}>(rolled back — SQL Editor tidak commit DML)</span>
          </span>
        )}
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
          {durationMs}ms
        </span>
        {/* Mode badge */}
        {mode && mode !== 'all' && (
          <span style={{
            fontFamily: "var(--font-mono)", fontSize: 10, padding: "2px 8px",
            background: mode === 'selection' ? "var(--cds-tag-blue-bg)" : "var(--cds-tag-green-bg)",
            color: mode === 'selection' ? "var(--cds-tag-blue-text)" : "var(--cds-tag-green-text)",
          }}>
            {mode === 'selection' ? '✂ Ran: Selection' : '→ Ran: Current Statement'}
          </span>
        )}
        {truncated && (
          <span style={{
            fontFamily: "var(--font-mono)", fontSize: 10, padding: "2px 8px",
            background: "var(--cds-tag-yellow-bg)", color: "var(--cds-tag-yellow-text)",
          }}>
            ⚠ Truncated to 500 rows
          </span>
        )}
      </div>

      {/* Table */}
      {isSelect && rows.length > 0 ? (
        <div style={{ overflow: "auto", flex: 1 }}>
          <table style={{
            width: "100%", borderCollapse: "collapse",
            fontFamily: "var(--font-mono)", fontSize: 12,
          }}>
            <thead style={{ position: "sticky", top: 0, zIndex: 1 }}>
              <tr style={{ background: "var(--cds-layer-03)" }}>
                {/* Row number header */}
                <th style={{
                  padding: "6px 10px", textAlign: "right",
                  color: "var(--cds-text-placeholder)", fontSize: 10,
                  borderBottom: "2px solid var(--cds-border-subtle)",
                  borderRight: "1px solid var(--cds-border-subtle)",
                  userSelect: "none", minWidth: 40,
                }}>#</th>
                {columns.map((col) => (
                  <th key={col} style={{
                    padding: "6px 12px", textAlign: "left",
                    fontWeight: 700, color: "var(--cds-text-primary)",
                    borderBottom: "2px solid var(--cds-border-subtle)",
                    borderRight: "1px solid var(--cds-border-subtle)",
                    whiteSpace: "nowrap",
                  }}>
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr
                  key={ri}
                  style={{ background: ri % 2 === 0 ? "var(--cds-layer-01)" : "var(--cds-layer-02)" }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-hover)"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = ri % 2 === 0 ? "var(--cds-layer-01)" : "var(--cds-layer-02)"; }}
                >
                  {/* Row number */}
                  <td style={{
                    padding: "5px 10px", textAlign: "right",
                    color: "var(--cds-text-placeholder)", fontSize: 10,
                    borderRight: "1px solid var(--cds-border-subtle)",
                    borderBottom: "1px solid var(--cds-border-subtle)",
                    userSelect: "none",
                  }}>{ri + 1}</td>
                  {(row as unknown[]).map((cell, ci) => {
                    const val = cell === null ? null : String(cell);
                    return (
                      <td key={ci} style={{
                        padding: "5px 12px",
                        color: val === null ? "var(--cds-text-placeholder)" : "var(--cds-text-primary)",
                        fontStyle: val === null ? "italic" : "normal",
                        borderRight: "1px solid var(--cds-border-subtle)",
                        borderBottom: "1px solid var(--cds-border-subtle)",
                        maxWidth: 320,
                        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                      }}>
                        {val === null ? "NULL" : val}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : isSelect && rows.length === 0 ? (
        <div style={{ padding: 24, color: "var(--cds-text-placeholder)", fontFamily: "var(--font-mono)", fontSize: 12 }}>
          Query returned 0 rows.
        </div>
      ) : (
        <div style={{ padding: 24, color: "var(--cds-text-placeholder)", fontFamily: "var(--font-mono)", fontSize: 12 }}>
          Statement executed successfully.
        </div>
      )}
    </div>
  );
}
