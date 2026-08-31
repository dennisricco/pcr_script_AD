"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { PCR_ENV_ORDER, PCR_ENV_LABELS } from "@/types/pcr.types";
import type { PcrRecord, PcrStatus } from "@/types/pcr.types";
import PageWrapper from "@/components/layout/PageWrapper";
import { PcrStatusBadge } from "@/components/features/pcr/PcrStatusBadge";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import { formatDate } from "@/lib/formatters";
import { apiGet, apiDelete } from "@/lib/api-client";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { SkeletonTable } from "@/components/ui/SkeletonLoader";

interface PcrListResponse {
  data: PcrRecord[];
  total: number;
  page: number;
  pageSize: number;
}

const statusFilterOptions = [
  { value: "",            label: "All Statuses" },
  { value: "draft",       label: "Draft" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed",   label: "Completed" },
  { value: "on_hold",     label: "On Hold" },
];

export default function PcrListPage() {
  const [search,       setSearch]  = useState("");
  const [statusFilter, setStatus]  = useState<PcrStatus | "">("");
  const [pcrs,         setPcrs]    = useState<PcrRecord[]>([]);
  const [loading,      setLoading] = useState(true);
  const [apiError,     setApiError] = useState<string | null>(null);
  const [deleting,     setDeleting] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{ id: string; pcrNumber: string } | null>(null);

  async function fetchPcrs() {
    setLoading(true);
    try {
      const result = await apiGet<PcrListResponse>("/pcr?pageSize=100");
      if (result.data) setPcrs(result.data);
    } catch {
      setApiError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchPcrs();
  }, []);

  const filtered = pcrs.filter((pcr) => {
    const matchSearch = !search ||
      pcr.pcrNumber.toLowerCase().includes(search.toLowerCase()) ||
      pcr.title.toLowerCase().includes(search.toLowerCase()) ||
      (pcr.jiraTicketKey ?? "").toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || pcr.status === statusFilter;
    return matchSearch && matchStatus;
  });

  async function handleDelete(id: string, pcrNumber: string) {
    if (!confirm(`Hapus PCR ${pcrNumber}? Tindakan ini tidak dapat dibatalkan.`)) return;
    setDeleting(id);
    try {
      await apiDelete(`/pcr/${id}`);
      setPcrs(prev => prev.filter(p => p.id !== id));
    } catch {
      // silently fail — could show error dialog in future
    } finally {
      setDeleting(null);
    }
  }

  async function confirmDelete() {
    if (!confirmTarget) return;
    setConfirmTarget(null);
    setDeleting(confirmTarget.id);
    try {
      await apiDelete(`/pcr/${confirmTarget.id}`);
      setPcrs(prev => prev.filter(p => p.id !== confirmTarget.id));
    } catch {
      // noop
    } finally {
      setDeleting(null);
    }
  }

  return (
    <PageWrapper>
      <ConfirmDialog
        open={!!confirmTarget}
        variant="danger"
        title="Hapus PCR"
        message={
          <>
            Yakin ingin menghapus <strong style={{ color: "var(--cds-interactive)" }}>{confirmTarget?.pcrNumber}</strong>?<br />
            Tindakan ini akan menghapus seluruh data tiket, query SQL, dan riwayat eksekusinya.
            <br /><br />Tindakan ini <strong>tidak dapat dibatalkan</strong>.
          </>
        }
        confirmLabel="Ya, Hapus"
        onConfirm={confirmDelete}
        onCancel={() => setConfirmTarget(null)}
      />
      {/* Header */}
      <div style={{ marginBottom: 24, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 300, color: "var(--cds-text-primary)", letterSpacing: "-0.01em" }}>
            PCR List
          </h2>
          <p style={{ fontSize: 13, color: "var(--cds-text-secondary)", marginTop: 3 }}>
            All Production Change Requests. Each PCR tracks which environments it has been executed on.
          </p>
        </div>
        {apiError && (
          <div style={{ padding: "6px 12px", background: "var(--cds-layer-02)", borderLeft: "3px solid var(--cds-support-warning)", fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--cds-text-secondary)" }}>
            ⚠ {apiError}
          </div>
        )}
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <input
            type="search"
            placeholder="Search PCR, title, JIRA…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              height: 32, padding: "0 12px", width: 220,
              background: "var(--cds-layer-01)", border: "none",
              borderBottom: "1px solid var(--cds-border-strong)",
              color: "var(--cds-text-primary)", fontFamily: "var(--font-sans)", fontSize: 13, outline: "none",
              cursor: "text",
            }}
            aria-label="Search PCR"
          />
          <Select
            options={statusFilterOptions}
            value={statusFilter}
            onChange={(v) => setStatus(v as PcrStatus | "")}
            ariaLabel="Filter by status"
            width={160}
          />
          <Link href="/pcr/add">
            <Button variant="primary" leftIcon={
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 14, height: 14 }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
            }>
              Add PCR
            </Button>
          </Link>
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div style={{ padding: "64px 16px", textAlign: "center" }}>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--cds-text-placeholder)" }}>
            No PCR records match your filters.
          </p>
        </div>
      ) : (
        <div style={{ border: "1px solid var(--cds-border-subtle)", overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 720 }}>
              <thead>
                <tr style={{ background: "var(--cds-layer-02)", borderBottom: "1px solid var(--cds-border-strong)" }}>
                  {["PCR Number", "Title / JIRA", "Status", ...PCR_ENV_ORDER.map((e) => PCR_ENV_LABELS[e]), "Created", ""].map((h) => (
                    <th key={h} style={{
                      padding: "10px 14px", textAlign: h === "Status" || PCR_ENV_ORDER.map(e => PCR_ENV_LABELS[e]).includes(h) ? "center" : "left",
                      fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600,
                      letterSpacing: "0.07em", textTransform: "uppercase",
                      color: "var(--cds-text-secondary)", whiteSpace: "nowrap",
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <SkeletonTable rows={3} cols={9} />
                ) : filtered.map((pcr, i) => (
                  <tr
                    key={pcr.id}
                    style={{
                      borderTop: i > 0 ? "1px solid var(--cds-border-subtle)" : undefined,
                      transition: "background var(--tr-fast)",
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-01)"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = ""; }}
                  >
                    {/* PCR Number */}
                    <td style={{ padding: "11px 14px", whiteSpace: "nowrap" }}>
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 700, color: "var(--cds-interactive)" }}>
                        {pcr.pcrNumber}
                      </span>
                    </td>

                    {/* Title / JIRA */}
                    <td style={{ padding: "11px 14px", maxWidth: 280 }}>
                      <p style={{ fontSize: 13, color: "var(--cds-text-primary)", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {pcr.title}
                      </p>
                      {pcr.jiraTicketKey && (
                        <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
                          {pcr.jiraTicketKey}
                        </span>
                      )}
                    </td>

                    {/* Status */}
                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                      <PcrStatusBadge status={pcr.status} />
                    </td>

                    {/* Environment columns — independent checkmarks */}
                    {PCR_ENV_ORDER.map((env) => {
                      const envData = pcr.environments[env];
                      const isTargeted = envData !== undefined;
                      const done = envData?.done;
                      const isProd = env === "PROD";
                      
                      if (!isTargeted) {
                        return (
                          <td key={env} style={{ padding: "11px 14px", textAlign: "center", verticalAlign: "middle" }}>
                            <div title={`${PCR_ENV_LABELS[env]}: N/A (Not Targeted)`} style={{ display: "flex", justifyContent: "center" }}>
                              <div style={{ width: 12, height: 2, background: "var(--cds-border-subtle)", borderRadius: 1 }} />
                            </div>
                          </td>
                        );
                      }

                      let color = "var(--cds-border-strong)";
                      if (done) color = isProd ? "var(--cds-support-error)" : "var(--cds-support-success)";

                      return (
                        <td key={env} style={{ padding: "11px 14px", textAlign: "center" }}>
                          <div
                            title={done
                                ? `${PCR_ENV_LABELS[env]}: Done by @${envData?.executedBy ?? "?"}`
                                : `${PCR_ENV_LABELS[env]}: Pending`
                            }
                            style={{
                              width: 20, height: 20, margin: "0 auto",
                              borderRadius: "50%",
                              border: `2px solid ${color}`,
                              background: done ? color : "transparent",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              transition: "all var(--tr-fast)",
                            }}
                          >
                            {done && (
                              <svg viewBox="0 0 12 10" fill="none" style={{ width: 8, height: 7 }}>
                                <path d="M1 5l3.5 3.5L11 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            )}
                          </div>
                        </td>
                      );
                    })}

                    {/* Created */}
                    <td style={{ padding: "11px 14px", whiteSpace: "nowrap" }}>
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
                        {formatDate(pcr.createdAt)}
                      </span>
                    </td>

                    {/* Action */}
                    <td style={{ padding: "11px 14px" }}>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <Link href={`/pcr/${pcr.id}`} style={{
                          fontFamily: "var(--font-mono)", fontSize: 11,
                          color: "var(--cds-interactive)", textDecoration: "none",
                          padding: "3px 10px",
                          background: "var(--cds-tag-blue-bg)",
                          whiteSpace: "nowrap",
                          display: "inline-block",
                        }}>
                          View →
                        </Link>
                        <button
                          onClick={() => setConfirmTarget({ id: pcr.id, pcrNumber: pcr.pcrNumber })}
                          disabled={deleting === pcr.id}
                          style={{
                            fontFamily: "var(--font-mono)", fontSize: 11,
                            color: deleting === pcr.id ? "var(--cds-text-placeholder)" : "var(--cds-support-error)",
                            background: "none", border: "1px solid currentColor",
                            padding: "3px 10px", cursor: deleting === pcr.id ? "not-allowed" : "pointer",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {deleting === pcr.id ? "…" : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div style={{
            padding: "10px 14px",
            borderTop: "1px solid var(--cds-border-subtle)",
            background: "var(--cds-layer-01)",
            fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)",
          }}>
            Showing {filtered.length} of {pcrs.length} records
          </div>
        </div>
      )}
    </PageWrapper>
  );
}
