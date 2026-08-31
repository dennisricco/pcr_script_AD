export default function ErrorAlert({ title = "Failed to load data", message }: { title?: string; message: string }) {
  return (
    <div role="alert" style={{
      display: "flex", alignItems: "flex-start", gap: 12,
      padding: "12px 16px",
      background: "var(--cds-tag-red-bg)",
      borderLeft: "3px solid var(--cds-support-error)",
    }}>
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
        style={{ width: 16, height: 16, flexShrink: 0, marginTop: 2, color: "var(--cds-support-error)" }} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
      </svg>
      <div>
        <p style={{ fontSize: 13, fontWeight: 600, color: "var(--cds-support-error)", marginBottom: 3 }}>{title}</p>
        <p style={{ fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--cds-text-secondary)" }}>{message}</p>
        <p style={{ fontSize: 11, color: "var(--cds-text-placeholder)", marginTop: 6 }}>
          Pastikan backend berjalan dan <code style={{ fontFamily: "var(--font-mono)" }}>NEXT_PUBLIC_API_BASE_URL</code> sudah benar di <code style={{ fontFamily: "var(--font-mono)" }}>.env.local</code>.
        </p>
      </div>
    </div>
  );
}
