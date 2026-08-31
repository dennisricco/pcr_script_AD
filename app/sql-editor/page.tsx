import type { Metadata } from "next";
import SqlEditor from "@/components/features/sql-editor/SqlEditor";

export const metadata: Metadata = {
  title: "SQL Editor — PCRAD",
  description: "Interactive SQL query editor for Oracle TEST environments",
};

export default function SqlEditorPage() {
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - var(--topbar-h))", overflow: "hidden" }}>
      {/* Page Header */}
      <div style={{
        padding: "14px 24px",
        borderBottom: "1px solid var(--cds-border-subtle)",
        background: "var(--cds-layer-02)",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexShrink: 0,
      }}>
        <div>
          <h1 style={{ fontSize: 16, fontWeight: 600, margin: 0, color: "var(--cds-text-primary)" }}>
            SQL Editor
          </h1>
          <p style={{ fontSize: 12, color: "var(--cds-text-placeholder)", margin: "3px 0 0", fontFamily: "var(--font-mono)" }}>
            Hanya tersedia untuk environment TEST — DML otomatis di-rollback
          </p>
        </div>
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          padding: "4px 12px",
          background: "var(--cds-tag-yellow-bg)",
          color: "var(--cds-tag-yellow-text)",
          fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600,
        }}>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 13, height: 13 }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
          </svg>
          TEST ENV ONLY
        </div>
      </div>

      {/* Editor */}
      <div style={{ flex: 1, overflow: "hidden" }}>
        <SqlEditor />
      </div>
    </div>
  );
}
