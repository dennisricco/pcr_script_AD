import type { ReactNode } from "react";

export interface Column<T> {
  key: string;
  header: string;
  width?: number | string;
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T) => string | number;
  emptyMessage?: string;
}

export default function DataTable<T>({
  columns, data, keyExtractor, emptyMessage = "No records found.",
}: DataTableProps<T>) {
  return (
    <div style={{
      border: "1px solid var(--cds-border-subtle)",
      background: "var(--cds-background)",
      overflow: "hidden",
      transition: "border-color var(--tr-base)",
    }}>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{
              background: "var(--cds-layer-01)",
              borderBottom: "1px solid var(--cds-border-strong)",
            }}>
              {columns.map((col) => (
                <th key={col.key} scope="col" style={{
                  padding: "10px 16px", textAlign: "left",
                  fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600,
                  letterSpacing: "0.07em", textTransform: "uppercase",
                  color: "var(--cds-text-secondary)", whiteSpace: "nowrap",
                  width: col.width,
                }}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} style={{
                  padding: "40px 16px", textAlign: "center",
                  fontFamily: "var(--font-mono)", fontSize: 13,
                  color: "var(--cds-text-placeholder)",
                }}>
                  {emptyMessage}
                </td>
              </tr>
            ) : data.map((row, i) => (
              <tr key={keyExtractor(row)} style={{
                borderTop: i > 0 ? "1px solid var(--cds-border-subtle)" : undefined,
                transition: "background var(--tr-fast)",
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-01)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = ""; }}>
                {columns.map((col) => (
                  <td key={col.key} style={{
                    padding: "11px 16px", fontSize: 13,
                    color: "var(--cds-text-secondary)", verticalAlign: "middle",
                  }}>
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
