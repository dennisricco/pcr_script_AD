/**
 * Add PCR page — /pcr/add
 * Form to create a new PCR with SQL queries and environment pipeline tracking.
 */

"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import PageWrapper from "@/components/layout/PageWrapper";
import AddPcrForm from "@/components/features/pcr/AddPcrForm";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

export default function AddPcrPage() {
  const router = useRouter();
  const [isDirty, setIsDirty]       = useState(false);
  const [showLeave, setShowLeave]   = useState(false);

  const handleDirty = useCallback(() => setIsDirty(true), []);
  const handleSaved = useCallback(() => {
    setIsDirty(false);
    router.push("/pcr?added=1");
  }, [router]);

  function handleBackClick(e: React.MouseEvent) {
    if (isDirty) {
      e.preventDefault();
      setShowLeave(true);
    }
  }

  // Handle browser refresh / close tab
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  return (
    <PageWrapper>
      <ConfirmDialog
        open={showLeave}
        variant="warning"
        title="Tinggalkan halaman?"
        message={
          <>
            Data tiket PCR yang sudah Anda isi <strong>belum disimpan</strong>.<br />
            Jika Anda keluar sekarang, seluruh isian akan hilang.
          </>
        }
        confirmLabel="Ya, Keluar"
        cancelLabel="Tetap di sini"
        onConfirm={() => router.push("/pcr")}
        onCancel={() => setShowLeave(false)}
      />

      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <a
            href="/pcr"
            onClick={handleBackClick}
            style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-interactive)", textDecoration: "none" }}
          >
            ← PCR List
          </a>
          <span style={{ color: "var(--cds-border-strong)" }}>/</span>
          <h2 style={{ fontSize: 20, fontWeight: 300, color: "var(--cds-text-primary)", letterSpacing: "-0.01em", margin: 0 }}>
            Add PCR
          </h2>
        </div>
        <p style={{ fontSize: 13, color: "var(--cds-text-secondary)" }}>
          Create a new Production Change Request. After submission, each query will enter the
          validation pipeline starting from Test 1 through to Production.
        </p>
      </div>

      <div style={{ maxWidth: 860 }}>
        <AddPcrForm onDirty={handleDirty} onSaved={handleSaved} />
      </div>
    </PageWrapper>
  );
}
