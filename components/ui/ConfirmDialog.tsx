/**
 * ConfirmDialog — custom modal konfirmasi sesuai tema aplikasi.
 * Menggantikan window.confirm() yang tampilan default-nya dari browser.
 *
 * Props:
 *   open      — apakah modal ditampilkan
 *   title     — judul dialog (heading)
 *   message   — pesan utama (bisa string atau ReactNode)
 *   onConfirm — callback jika user menekan tombol konfirmasi
 *   onCancel  — callback jika user membatalkan
 *   variant   — 'warning' (kuning) | 'danger' (merah) | 'info' (biru)
 *   confirmLabel — teks tombol konfirmasi (default: "Ya, Lanjutkan")
 *   cancelLabel  — teks tombol batal (default: "Batal")
 */

"use client";

import { useEffect, ReactNode } from "react";
import Button from "@/components/ui/Button";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
  variant?: "warning" | "danger" | "info";
  confirmLabel?: string;
  cancelLabel?: string;
}

const variantColors: Record<string, { accent: string; bg: string; icon: ReactNode }> = {
  warning: {
    accent: "var(--cds-support-warning)",
    bg: "rgba(255,193,7,0.08)",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="currentColor" width="20" height="20">
        <path d="M16 2L1 30h30L16 2zm0 5.6l11.2 21.4H4.8L16 7.6zM15 13h2v8h-2v-8zm0 10h2v2h-2v-2z" />
      </svg>
    ),
  },
  danger: {
    accent: "var(--cds-support-error)",
    bg: "rgba(218,30,40,0.08)",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="currentColor" width="20" height="20">
        <path d="M16 2C8.3 2 2 8.3 2 16s6.3 14 14 14 14-6.3 14-14S23.7 2 16 2zm0 26C9.4 28 4 22.6 4 16S9.4 4 16 4s12 5.4 12 12-5.4 12-12 12zM15 9h2v10h-2V9zm0 12h2v2h-2v-2z" />
      </svg>
    ),
  },
  info: {
    accent: "var(--cds-interactive)",
    bg: "rgba(15,98,254,0.08)",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="currentColor" width="20" height="20">
        <path d="M16 2C8.3 2 2 8.3 2 16s6.3 14 14 14 14-6.3 14-14S23.7 2 16 2zm0 26C9.4 28 4 22.6 4 16S9.4 4 16 4s12 5.4 12 12-5.4 12-12 12zM15 14h2v8h-2v-8zm0-4h2v2h-2v-2z" />
      </svg>
    ),
  },
};

export default function ConfirmDialog({
  open,
  title,
  message,
  onConfirm,
  onCancel,
  variant = "warning",
  confirmLabel = "Ya, Lanjutkan",
  cancelLabel = "Batal",
}: ConfirmDialogProps) {
  const colors = variantColors[variant];

  // ESC key closes the dialog
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 9000,
        display: "flex", alignItems: "center", justifyContent: "center",
        background: "rgba(0,0,0,0.55)",
        backdropFilter: "blur(4px)",
        animation: "fadeIn 0.15s ease",
      }}
      onClick={onCancel} // click outside = cancel
    >
      <div
        onClick={(e) => e.stopPropagation()} // prevent backdrop click bubbling
        style={{
          width: "100%", maxWidth: 440,
          background: "var(--cds-layer-01)",
          border: "1px solid var(--cds-border-subtle)",
          boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
          display: "flex", flexDirection: "column",
          animation: "slideUp 0.2s ease",
        }}
      >
        {/* Header */}
        <div style={{
          padding: "14px 18px",
          background: colors.bg,
          borderBottom: `1px solid ${colors.accent}44`,
          display: "flex", alignItems: "center", gap: 10,
        }}>
          <span style={{ display: "flex", alignItems: "center", color: colors.accent }}>{colors.icon}</span>
          <span style={{
            fontFamily: "var(--font-sans)", fontSize: 14, fontWeight: 600,
            color: colors.accent,
          }}>
            {title}
          </span>
        </div>

        {/* Body */}
        <div style={{ padding: "16px 18px" }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 12,
            color: "var(--cds-text-secondary)",
            lineHeight: 1.75,
          }}>
            {message}
          </div>
        </div>

        {/* Footer */}
        <div style={{
          padding: "12px 18px",
          borderTop: "1px solid var(--cds-border-subtle)",
          display: "flex", justifyContent: "flex-end", gap: 8,
        }}>
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={variant === "danger" ? "danger" : "primary"}
            size="sm"
            onClick={onConfirm}
            style={variant === "warning" ? { background: colors.accent, color: "#000" } : undefined}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { transform: translateY(12px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
      `}</style>
    </div>
  );
}
