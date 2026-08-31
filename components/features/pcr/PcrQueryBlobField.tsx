"use client";

/**
 * PcrQueryBlobField — upload field for PCR queries that contain a file (BLOB).
 *
 * Architecture:
 *   FE: user selects file → POST /api/pcr-attachments (multipart/form-data)
 *       → BE returns { attachmentId, filename, sizeBytes, previewUrl }
 *       → FE stores attachmentId in the query form
 *       → On PCR save: { queryType: "blob_file", attachmentId }
 *
 *   BE: stores file in Oracle BLOB or file storage
 *       → Returns previewUrl (signed URL for images, or download link)
 *       → At execution time: injects BLOB into the SQL template
 *
 * SQL template example:
 *   INSERT INTO MAV_CONTENT.CONTENT_BLOB (ID, DATA, MIME_TYPE)
 *   VALUES (SEQ.NEXTVAL, :blob_data, 'image/png');
 *
 *   The :blob_data placeholder is replaced by BE with the actual file bytes.
 */

import { useState, useRef } from "react";
import type { PcrQueryAttachment } from "@/types/pcr.types";

interface PcrQueryBlobFieldProps {
  attachment?: PcrQueryAttachment | null;
  onAttachmentChange: (attachment: PcrQueryAttachment | null) => void;
}

const MAX_FILE_SIZE_MB = 10;

export default function PcrQueryBlobField({
  attachment,
  onAttachmentChange,
}: PcrQueryBlobFieldProps) {
  const [uploading,  setUploading]  = useState(false);
  const [error,      setError]      = useState<string | null>(null);
  const [dragOver,   setDragOver]   = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setError(null);

    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setError(`File too large. Maximum size is ${MAX_FILE_SIZE_MB}MB.`);
      return;
    }

    setUploading(true);

    // Mock upload — replace with real API call:
    // const form = new FormData(); form.append("file", file);
    // const res = await apiPost<PcrQueryAttachment>("/pcr-attachments", form);
    await new Promise((r) => setTimeout(r, 800));

    const mockAttachment: PcrQueryAttachment = {
      id:          `att-${Date.now()}`,
      filename:    file.name,
      mimeType:    file.type || "application/octet-stream",
      sizeBytes:   file.size,
      source:      "manual",
      uploadedAt:  new Date().toISOString(),
      uploadedBy:  "d.riccoh",
      storageRef:  `blob://pcr-attachments/${Date.now()}-${file.name}`,
      previewUrl:  file.type.startsWith("image/")
        ? URL.createObjectURL(file)
        : undefined,
    };

    onAttachmentChange(mockAttachment);
    setUploading(false);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  if (attachment) {
    const isJiraSource = attachment.source === "jira";

    return (
      <div style={{
        border: `1px solid ${isJiraSource ? "rgba(15,98,254,0.3)" : "var(--cds-border-subtle)"}`,
        background: isJiraSource ? "rgba(15,98,254,0.05)" : "var(--cds-layer-02)",
        padding: "10px 14px",
        display: "flex", alignItems: "center", gap: 12,
      }}>
        {/* Icon */}
        {isJiraSource ? (
          <div style={{
            width: 40, height: 40, flexShrink: 0,
            background: "rgba(15,98,254,0.1)",
            border: "1px solid rgba(15,98,254,0.25)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            {/* JIRA-like icon */}
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
              style={{ width: 18, height: 18, color: "var(--cds-interactive)" }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244" />
            </svg>
          </div>
        ) : attachment.previewUrl ? (
          <img
            src={attachment.previewUrl}
            alt={attachment.filename}
            style={{ width: 40, height: 40, objectFit: "cover", flexShrink: 0, border: "1px solid var(--cds-border-subtle)" }}
          />
        ) : (
          <div style={{
            width: 40, height: 40, flexShrink: 0,
            background: "var(--cds-layer-01)",
            border: "1px solid var(--cds-border-subtle)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
              style={{ width: 18, height: 18, color: "var(--cds-text-placeholder)" }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="m18.375 12.739-7.693 7.693a4.5 4.5 0 0 1-6.364-6.364l10.94-10.94A3 3 0 1 1 19.5 7.372L8.552 18.32m.009-.01-.01.01m5.699-9.941-7.81 7.81a1.5 1.5 0 0 0 2.112 2.13" />
            </svg>
          </div>
        )}

        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 12, fontWeight: 500, color: "var(--cds-text-primary)", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {attachment.filename}
          </p>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)", margin: "2px 0 0" }}>
            {attachment.mimeType} · {formatBytes(attachment.sizeBytes)}
          </p>
          {isJiraSource ? (
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--cds-interactive)", margin: "2px 0 0" }}>
              Sumber: JIRA attachment ID {attachment.jiraAttachmentId} — didownload BE saat eksekusi
            </p>
          ) : (
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--cds-text-placeholder)", margin: "2px 0 0" }}>
              ref: {attachment.storageRef}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onAttachmentChange(null)}
          style={{ background: "none", border: "none", cursor: "pointer", color: "var(--cds-support-error)", fontFamily: "var(--font-mono)", fontSize: 11, flexShrink: 0 }}
        >
          {isJiraSource ? "Ganti" : "Remove"}
        </button>
      </div>
    );
  }

  return (
    <div>
      <div
        onClick={() => inputRef.current?.click()}
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        style={{
          border: `2px dashed ${dragOver ? "var(--cds-interactive)" : "var(--cds-border-strong)"}`,
          background: dragOver ? "rgba(15,98,254,0.06)" : "var(--cds-layer-01)",
          padding: "20px 16px",
          textAlign: "center",
          cursor: "pointer",
          transition: "all var(--tr-fast)",
          display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
        }}
      >
        {uploading ? (
          <svg className="animate-spin" style={{ width: 20, height: 20, color: "var(--cds-interactive)" }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
            style={{ width: 24, height: 24, color: "var(--cds-text-placeholder)" }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="m18.375 12.739-7.693 7.693a4.5 4.5 0 0 1-6.364-6.364l10.94-10.94A3 3 0 1 1 19.5 7.372L8.552 18.32m.009-.01-.01.01m5.699-9.941-7.81 7.81a1.5 1.5 0 0 0 2.112 2.13" />
          </svg>
        )}
        <p style={{ fontSize: 12, color: "var(--cds-text-secondary)", margin: 0 }}>
          {uploading ? "Uploading…" : "Drop file here or click to browse"}
        </p>
        <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)", margin: 0 }}>
          Max {MAX_FILE_SIZE_MB}MB · any file type
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        style={{ display: "none" }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />

      {error && (
        <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-support-error)", marginTop: 6 }}>
          {error}
        </p>
      )}

      <div style={{ marginTop: 8, padding: "8px 10px", background: "var(--cds-layer-02)", border: "1px solid var(--cds-border-subtle)" }}>
        <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)", margin: 0, lineHeight: 1.6 }}>
          File akan disimpan di Oracle BLOB. Gunakan <code>:blob_data</code> sebagai placeholder di SQL.
          Contoh: <code>INSERT INTO TABLE (DATA) VALUES (:blob_data)</code>
        </p>
      </div>
    </div>
  );
}
