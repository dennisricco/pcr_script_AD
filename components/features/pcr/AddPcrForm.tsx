"use client";

/**
 * AddPcrForm — create a new PCR from a JIRA ticket.
 *
 * Flow:
 *  1. User searches and selects a JIRA PCR ticket via JiraTicketPicker
 *  2. Form auto-populates title and SQL queries from the JIRA ticket
 *  3. User marks environment status (independent checkboxes)
 *  4. User can review/edit extracted SQL queries
 *  5. [NEW] User picks validation env (TEST_1/2/3) → Validate SQL against Oracle
 *  6. On submit: POST to /api/pcr → saved to Supabase
 */

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { JiraIssueMapped } from "@/types/jira-pcr.types";
import type { PcrEnvironment, PcrEnvRecord, PcrQueryType, PcrQueryAttachment } from "@/types/pcr.types";
import { PCR_ENV_ORDER, PCR_ENV_LABELS } from "@/types/pcr.types";
import { detectEnvironmentHints } from "@/lib/jira-pcr-mapper";
import Button from "@/components/ui/Button";
import PcrEnvChecklist from "@/components/features/pcr/PcrEnvChecklist";
import JiraTicketPicker from "@/components/features/pcr/JiraTicketPicker";
import PcrQueryBlobField from "@/components/features/pcr/PcrQueryBlobField";
import { apiPost } from "@/lib/api-client";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

// ─── Oracle Error Banner ───────────────────────────────────────────────────────
/**
 * Detects Oracle connection/configuration errors and renders an actionable banner.
 * For other errors, renders a plain error message.
 */
function OracleErrorBanner({ message }: { message: string }) {
  const isConnectionErr =
    /no password configured|Oracle connection for|timed out|ORA-|NI-|TNS:|getaddrinfo|ECONNREFUSED|connect failed/i.test(message);

  if (isConnectionErr) {
    const envMatch = message.match(/for (TEST_\d|PRE_PROD|PROD)/i);
    const envName  = envMatch?.[1] ?? "environment yang dipilih";

    return (
      <div style={{
        padding: "12px 16px",
        background: "rgba(255,195,0,0.08)",
        borderLeft: "3px solid var(--cds-support-warning)",
        display: "flex", flexDirection: "column", gap: 6,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 14 }}>⚠️</span>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 700, color: "var(--cds-support-warning)" }}>
            Koneksi Oracle {envName} belum dikonfigurasi
          </span>
        </div>
        <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)", margin: 0 }}>
          Fitur Validate dan Dry Run memerlukan koneksi aktif ke Oracle DB. Langkah yang harus dilakukan:
        </p>
        <ol style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)", margin: "2px 0 0", paddingLeft: 18, lineHeight: 1.8 }}>
          <li>Buka halaman <a href="/settings" style={{ color: "var(--cds-interactive)", textDecoration: "underline" }}>Settings → Oracle Connections</a></li>
          <li>Klik <strong>Edit</strong> / <strong>Configure</strong> pada environment <strong>{envName}</strong></li>
          <li>Isi Host, Port, SID / Service Name, Username, dan Password</li>
          <li>Klik <strong>Test Connection</strong> untuk memastikan berhasil</li>
          <li>Klik <strong>Save</strong>, lalu kembali ke halaman ini dan coba lagi</li>
        </ol>
        <details style={{ marginTop: 4 }}>
          <summary style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)", cursor: "pointer" }}>
            Detail error teknis
          </summary>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-tag-red-text)", margin: "4px 0 0", wordBreak: "break-all" }}>
            {message}
          </p>
        </details>
      </div>
    );
  }

  return (
    <div style={{ padding: "8px 14px", background: "var(--cds-tag-red-bg)", fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-tag-red-text)" }}>
      ✗ {message}
    </div>
  );
}

interface QueryDraft {
  id: string;
  order: number;
  description: string;
  queryType: PcrQueryType;
  sqlContent: string;
  attachment?: PcrQueryAttachment | null;
}

export interface QueryValidationResult {
  order: number;
  valid: boolean;
  errorMessage: string | null;
  warning: string | null;
  statementType: string | null;
}

interface ValidationResponse {
  environment: PcrEnvironment;
  results: QueryValidationResult[];
}

export interface SubStatementResult {
  subIndex: number;
  sqlPreview: string;
  status: 'success' | 'failed' | 'skipped';
  rowsAffected: number | null;
  errorMessage: string | null;
  durationMs: number;
  columns?: string[];
  rows?: unknown[][];
}

export interface DryRunQueryResult {
  order: number;
  status: 'success' | 'failed';
  rowsAffected: number | null;
  errorMessage: string | null;
  durationMs: number;
  statementCount: number;                // total statements detected in this block
  subStatements?: SubStatementResult[];  // present only when statementCount > 1
  columns?: string[];                    // only for single-statement SELECT results
  rows?: unknown[][];
}

export interface DryRunResult {
  environment: PcrEnvironment;
  results: DryRunQueryResult[];
  allSuccess: boolean;
  totalRowsAffected: number;
  rolledBack: boolean;
  committed: boolean;
}

const TEST_ENVS: PcrEnvironment[] = ['TEST_1', 'TEST_2', 'TEST_3'];

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "8px 12px",
  fontFamily: "var(--font-sans)", fontSize: 13,
  color: "var(--cds-text-primary)",
  background: "var(--cds-layer-01)",
  border: "none", borderBottom: "1px solid var(--cds-border-strong)",
  outline: "none", lineHeight: 1.5,
};

function makeEmptyEnvs(): Record<PcrEnvironment, PcrEnvRecord> {
  return Object.fromEntries(
    PCR_ENV_ORDER.map((env) => [env, { done: false }])
  ) as Record<PcrEnvironment, PcrEnvRecord>;
}

export default function AddPcrForm({
  onDirty,
  onSaved,
}: {
  onDirty?: () => void;
  onSaved?: () => void;
} = {}) {
  const router = useRouter();

  const [selectedIssue,   setSelectedIssue]   = useState<JiraIssueMapped | null>(null);
  const [queries,         setQueries]         = useState<QueryDraft[]>([]);
  const [environments,    setEnvironments]    = useState<Record<PcrEnvironment, PcrEnvRecord>>(makeEmptyEnvs());
  const [loading,         setLoading]         = useState(false);
  const [error,           setError]           = useState<string | null>(null);

  /**
   * Tracks whether the user has manually modified any queries.
   * When true, Jira poll updates will NOT overwrite query SQL content —
   * only non-query metadata (title, environments) will be refreshed.
   */
  const userEditedQueriesRef = useRef(false);

  /** Key of the last issue that was fully loaded into the form. */
  const lastLoadedKeyRef = useRef<string | null>(null);

  // Validate + Dry Run state
  const [validateEnv,       setValidateEnv]       = useState<PcrEnvironment>("TEST_1");
  // Step 4a — Validate (EXPLAIN PLAN)
  const [validating,        setValidating]        = useState(false);
  const [validateResults,   setValidateResults]   = useState<QueryValidationResult[] | null>(null);
  const [validateError,     setValidateError]     = useState<string | null>(null);
  // Step 4b — Dry Run (execute + rollback/commit)
  const [dryRunning,        setDryRunning]        = useState(false);
  const [dryRunResult,      setDryRunResult]      = useState<DryRunResult | null>(null);
  const [dryRunError,       setDryRunError]       = useState<string | null>(null);
  const [autoRollback,      setAutoRollback]      = useState(true); // true = simulasi aman, false = commit permanen

  // Dialog konfirmasi custom (menggantikan window.confirm)
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    title: string;
    message: string;
    variant: "warning" | "danger" | "info";
    confirmLabel: string;
    onConfirm: () => void;
  }>({
    open: false, title: "", message: "", variant: "warning", confirmLabel: "Ya, Lanjutkan",
    onConfirm: () => {},
  });

  function showConfirm(opts: {
    title: string;
    message: string;
    variant?: "warning" | "danger" | "info";
    confirmLabel?: string;
    onConfirm: () => void;
  }) {
    setConfirmDialog({
      open: true,
      title: opts.title,
      message: opts.message,
      variant: opts.variant ?? "warning",
      confirmLabel: opts.confirmLabel ?? "Ya, Lanjutkan",
      onConfirm: opts.onConfirm,
    });
  }

  function closeConfirm() {
    setConfirmDialog((prev) => ({ ...prev, open: false }));
  }

  const allValidated = validateResults !== null && validateResults.every((r) => r.valid);
  const dryRunDone   = dryRunResult !== null && dryRunResult.allSuccess;

  // ── Main effect: react to selectedIssue changes ────────────────────────
  useEffect(() => {
    if (!selectedIssue) {
      setQueries([]);
      setEnvironments(makeEmptyEnvs());
      setValidateResults(null);
      setDryRunResult(null);
      lastLoadedKeyRef.current  = null;
      userEditedQueriesRef.current = false;
      return;
    }

    const isNewTicket = lastLoadedKeyRef.current !== selectedIssue.key;

    if (isNewTicket) {
      // ── Fresh ticket selected: full replace of all form state ───────────────
      lastLoadedKeyRef.current     = selectedIssue.key;
      userEditedQueriesRef.current = false;

      const extracted = selectedIssue.extractedSqlQueries.map((q) => ({
        id:          `q-${q.order}`,
        order:       q.order,
        description: q.contextLabel || `Query ${q.order}`,
        queryType:   (q.requiresBlob ? "blob_file" : "sql") as PcrQueryType,
        sqlContent:  q.sqlContent,
        attachment:  q.requiresBlob && q.suggestedAttachments.length > 0
          ? {
              id:               `jira-${q.suggestedAttachments[0].id}`,
              filename:         q.suggestedAttachments[0].filename,
              mimeType:         q.suggestedAttachments[0].mimeType,
              sizeBytes:        q.suggestedAttachments[0].sizeBytes,
              uploadedAt:       q.suggestedAttachments[0].createdAt,
              uploadedBy:       q.suggestedAttachments[0].author,
              source:           "jira" as const,
              jiraAttachmentId: q.suggestedAttachments[0].id,
              jiraContentUrl:   q.suggestedAttachments[0].content,
            }
          : null,
      }));
      setQueries(
        extracted.length > 0
          ? extracted
          : [{ id: "q-1", order: 1, description: "", queryType: "sql" as PcrQueryType, sqlContent: "", attachment: null }]
      );

      const hints = detectEnvironmentHints(selectedIssue);
      setEnvironments((prev) => {
        const updated = { ...prev };
        PCR_ENV_ORDER.forEach((env) => {
          if (hints[env]) updated[env] = { done: true, executedAt: undefined, executedBy: undefined };
        });
        return updated;
      });

      // Reset step 4
      setValidateResults(null);
      setValidateError(null);
      setDryRunResult(null);
      setDryRunError(null);

    } else {
      // ── Same ticket, Jira poll updated it ─────────────────────────────
      // Only update query SQL content if user has NOT manually edited them.
      // This prevents poll-triggered updates from overwriting user's changes.
      if (!userEditedQueriesRef.current && selectedIssue.extractedSqlQueries.length > 0) {
        const refreshed = selectedIssue.extractedSqlQueries.map((q) => ({
          id:          `q-${q.order}`,
          order:       q.order,
          description: q.contextLabel || `Query ${q.order}`,
          queryType:   (q.requiresBlob ? "blob_file" : "sql") as PcrQueryType,
          sqlContent:  q.sqlContent,
          attachment:  q.requiresBlob && q.suggestedAttachments.length > 0
            ? {
                id:               `jira-${q.suggestedAttachments[0].id}`,
                filename:         q.suggestedAttachments[0].filename,
                mimeType:         q.suggestedAttachments[0].mimeType,
                sizeBytes:        q.suggestedAttachments[0].sizeBytes,
                uploadedAt:       q.suggestedAttachments[0].createdAt,
                uploadedBy:       q.suggestedAttachments[0].author,
                source:           "jira" as const,
                jiraAttachmentId: q.suggestedAttachments[0].id,
                jiraContentUrl:   q.suggestedAttachments[0].content,
              }
            : null,
        }));
        setQueries(refreshed);
        // Reset validation since Jira content may have changed
        setValidateResults(null);
        setDryRunResult(null);
      }
      // Always update environment hints from refreshed Jira data
      const hints = detectEnvironmentHints(selectedIssue);
      setEnvironments((prev) => {
        const updated = { ...prev };
        PCR_ENV_ORDER.forEach((env) => {
          if (hints[env] && !prev[env]?.done) {
            updated[env] = { done: true, executedAt: undefined, executedBy: undefined };
          }
        });
        return updated;
      });
    }
  }, [selectedIssue]);

  // Handle browser back button to clear selected ticket instead of leaving the page
  useEffect(() => {
    const handlePopState = () => {
      if (!window.location.search.includes("selected=1") && selectedIssue) {
        setSelectedIssue(null);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [selectedIssue]);

  function handleSelectIssue(issue: JiraIssueMapped | null) {
    setSelectedIssue(issue);
    if (issue) {
      onDirty?.(); // mark form as dirty when user picks a ticket
      window.history.pushState({ ticketSelected: true }, "", "?selected=1");
    } else if (!issue && selectedIssue) {
      // User clicked "Change" to clear the ticket
      if (window.location.search.includes("selected=1")) {
        window.history.back(); // Pops the state, triggers popstate listener to clear ticket
        return;
      }
    }
    setSelectedIssue(issue);
  };

  // Reset validation when SQL changes
  function updateQuery(id: string, field: "description" | "sqlContent", value: string) {
    // Mark that user has manually edited queries — guard against poll overwrite
    if (field === "sqlContent") userEditedQueriesRef.current = true;
    setQueries((prev) => prev.map((q) => q.id === id ? { ...q, [field]: value } : q));
    if (field === "sqlContent") { setValidateResults(null); setDryRunResult(null); }
  }

  function addQuery() {
    userEditedQueriesRef.current = true; // user added a query manually
    setQueries((prev) => [
      ...prev,
      { id: `q-${Date.now()}`, order: prev.length + 1, description: "", queryType: "sql" as PcrQueryType, sqlContent: "", attachment: null },
    ]);
    setValidateResults(null);
    setDryRunResult(null);
  }

  function removeQuery(id: string) {
    userEditedQueriesRef.current = true; // user removed a query manually
    setQueries((prev) => prev.filter((q) => q.id !== id).map((q, i) => ({ ...q, order: i + 1 })));
    setValidateResults(null);
    setDryRunResult(null);
  }

  function updateQueryType(id: string, queryType: PcrQueryType) {
    setQueries((prev) => prev.map((q) => q.id === id ? { ...q, queryType, attachment: null } : q));
    setValidateResults(null);
    setDryRunResult(null);
  }

  function updateQueryAttachment(id: string, attachment: PcrQueryAttachment | null) {
    setQueries((prev) => prev.map((q) => q.id === id ? { ...q, attachment } : q));
  }

  // ── Step 4a: Validate SQL (EXPLAIN PLAN) ────────────────────────────────────
  async function handleValidate() {
    const sqlQueries = queries.filter((q) => q.queryType === "sql" && q.sqlContent.trim());
    if (sqlQueries.length === 0) { setValidateError("Tidak ada SQL query."); return; }

    setValidating(true);
    setValidateError(null);
    setValidateResults(null);
    setDryRunResult(null);

    try {
      const resp = await apiPost<ValidationResponse>("/execution/validate", {
        environment: validateEnv,
        queries: sqlQueries.map((q) => ({ order: q.order, sql_text: q.sqlContent })),
      });
      setValidateResults(resp.results);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal terhubung ke Oracle.";
      setValidateError(msg);
    } finally {
      setValidating(false);
    }
  }

  // ── Step 4b: Dry Run (execute + rollback) ────────────────────────────────────
  async function handleDryRun() {
    const runQueries = queries.filter((q) => 
      (q.queryType === "sql" && q.sqlContent.trim()) || 
      (q.queryType === "blob_file" && q.sqlContent.trim() && q.attachment)
    );
    if (runQueries.length === 0) { setDryRunError("Tidak ada SQL/BLOB query yang valid."); return; }

    const hasBlob = runQueries.some((q) => q.queryType === "blob_file");
    const isCommit = !autoRollback;

    function doRun() {
      closeConfirm();
      setDryRunning(true);
      setDryRunError(null);
      setDryRunResult(null);

      apiPost<DryRunResult>("/execution/dry-run", {
        environment: validateEnv,
        commit: isCommit,
        queries: runQueries.map((q) => ({
          order: q.order,
          sql_text: q.sqlContent,
          query_type: q.queryType,
          jira_content_url: q.attachment?.jiraContentUrl ?? null,
        })),
      })
        .then((resp) => setDryRunResult(resp))
        .catch((err) => setDryRunError(err instanceof Error ? err.message : "Gagal terhubung ke Oracle."))
        .finally(() => setDryRunning(false));
    }

    // Tampilkan konfirmasi custom sesuai kondisi
    if (isCommit && hasBlob) {
      showConfirm({
        title: "Konfirmasi Execute & Commit (File/BLOB)",
        message: "Anda akan mengeksekusi query File/BLOB ke database Oracle dan melakukan COMMIT permanen.\n\nPastikan:\n• File attachment yang dipilih sudah benar\n• Anda siap dengan perubahan permanen di database",
        variant: "danger",
        confirmLabel: "Execute & Commit",
        onConfirm: doRun,
      });
    } else if (isCommit) {
      showConfirm({
        title: "Konfirmasi Execute & Commit",
        message: "Anda akan mengeksekusi query ke database Oracle dan melakukan COMMIT permanen.\n\nData akan benar-benar berubah di database. Pastikan Anda sudah yakin sebelum melanjutkan!",
        variant: "danger",
        confirmLabel: "Execute & Commit",
        onConfirm: doRun,
      });
    } else if (hasBlob) {
      showConfirm({
        title: "Peringatan: Query File / BLOB",
        message: "Anda akan melakukan Dry Run pada query File/BLOB.\n\nPastikan file attachment yang dipilih sudah benar! Mengeksekusi file biner yang salah dapat merusak ekosistem atau konfigurasi aplikasi.\n\nMode ini aman (Auto Rollback) — perubahan tidak akan disimpan permanen.",
        variant: "warning",
        confirmLabel: "Lanjutkan Dry Run",
        onConfirm: doRun,
      });
    } else {
      doRun();
    }
  }

  // ── Submit PCR to Supabase ────────────────────────────────────────────────────
  const sqlQueries    = queries.filter((q) => q.queryType === "sql");
  const canValidate   = !!selectedIssue && sqlQueries.some((q) => q.sqlContent.trim());
  const canRunDryRun  = allValidated; // dry run hanya bisa setelah validate lulus
  const canSubmit     = !!selectedIssue && queries.every((q) =>
    q.description.trim() &&
    (q.queryType === "blob_file" ? !!q.attachment : q.sqlContent.trim())
  ) && (sqlQueries.length === 0 || dryRunDone);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || !selectedIssue) return;
    setLoading(true);
    setError(null);

    try {
      await apiPost("/pcr", {
        ticket_key:       selectedIssue.key,
        title:            selectedIssue.summary,
        description:      selectedIssue.description,
        jira_snapshot:    selectedIssue,
        queries: queries.map((q) => ({
          order_index:          q.order,
          query_type:           q.queryType,
          sql_text:             q.sqlContent || null, // Harus selalu dikirim walau tipe BLOB
          jira_content_url:     q.attachment?.jiraContentUrl ?? null,
          jira_attachment_id:   q.attachment?.id ?? null,
          attachment_filename:  q.attachment?.filename ?? null,
          attachment_mime_type: q.attachment?.mimeType ?? null,
          description:          q.description,
        })),
        environments: PCR_ENV_ORDER.filter((env) => environments[env].done),
      });
      router.push("/pcr?added=1");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
      setLoading(false);
    }
  }

  return (
    <>
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 28 }}>

      {/* STEP 1 — Select JIRA Ticket */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ borderLeft: "3px solid var(--cds-interactive)", paddingLeft: 12 }}>
          <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--cds-text-primary)", margin: 0 }}>
            Step 1 — Select JIRA Ticket
          </h3>
          <p style={{ fontSize: 12, color: "var(--cds-text-secondary)", marginTop: 3 }}>
            Search for a PCR-type JIRA ticket. SQL queries will be extracted automatically from the ticket description.
          </p>
        </div>
        <JiraTicketPicker selected={selectedIssue} onSelect={handleSelectIssue} />
      </section>

      {/* STEP 2 — Environment Status (only shown after ticket selected) */}
      {selectedIssue && (
        <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ borderLeft: "3px solid var(--cds-interactive)", paddingLeft: 12 }}>
            <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--cds-text-primary)", margin: 0 }}>
              Step 2 — Target Environments
            </h3>
            <p style={{ fontSize: 12, color: "var(--cds-text-secondary)", margin: "4px 0 0", lineHeight: 1.5 }}>
              Pilih environment yang <strong>wajib dilewati</strong> oleh tiket ini.
              Lingkungan yang tidak dicentang akan diabaikan (N/A) dari sistem pelacakan.
            </p>
          </div>

          <div style={{ border: "1px solid var(--cds-border-subtle)", overflow: "hidden" }}>
            <PcrEnvChecklist
              environments={environments}
              mode="target"
              onChange={(env, done) => {
                setEnvironments((prev) => ({
                  ...prev,
                  [env]: { ...prev[env], done }, // just track 'done' as 'targeted' here
                }));
              }}
            />
          </div>
        </section>
      )}

      {/* STEP 3 — Review SQL Queries */}
      {selectedIssue && queries.length > 0 && (
        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ borderLeft: "3px solid var(--cds-interactive)", paddingLeft: 12 }}>
              <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--cds-text-primary)", margin: 0 }}>
                Step 3 — Review SQL Queries
              </h3>
              <p style={{ fontSize: 12, color: "var(--cds-text-secondary)", marginTop: 3 }}>
                Queries extracted from the JIRA description. You can edit or add more.
              </p>
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={addQuery}
              leftIcon={
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 13, height: 13 }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
              }>
              Add Query
            </Button>
          </div>

          {queries.map((query) => (
            <div key={query.id} style={{ border: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-01)", overflow: "hidden" }}>
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                padding: "8px 14px",
                background: "var(--cds-layer-02)", borderBottom: "1px solid var(--cds-border-subtle)",
              }}>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, color: "var(--cds-text-secondary)" }}>
                  Query {query.order}
                </span>
                {queries.length > 1 && (
                  <button type="button" onClick={() => removeQuery(query.id)}
                    style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-support-error)", background: "none", border: "none", cursor: "pointer" }}>
                    Remove
                  </button>
                )}
              </div>

              {/* Multi-statement warning — shown when {code} block has > 1 SQL statement */}
              {(() => {
                const src = selectedIssue?.extractedSqlQueries.find((q2) => q2.order === query.order);
                if (!src?.hasMultipleStatements) return null;
                return (
                  <div style={{
                    display: "flex", alignItems: "flex-start", gap: 8,
                    padding: "8px 14px",
                    background: "var(--cds-tag-red-bg)",
                    borderBottom: "1px solid rgba(218,30,40,0.2)",
                  }}>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
                      style={{ width: 13, height: 13, color: "var(--cds-support-error)", flexShrink: 0, marginTop: 1 }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
                    </svg>
                    <div>
                      <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, color: "var(--cds-support-error)", margin: 0 }}>
                        Blok ini berisi beberapa statement SQL sekaligus
                      </p>
                      <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-tag-red-text)", margin: "3px 0 0", lineHeight: 1.5 }}>
                        Idealnya tiap statement dipisah menjadi blok {"{code}"} tersendiri di tiket JIRA.
                        Sistem tetap bisa memproses, tapi execution order dan error handling per-statement tidak bisa dijamin.
                        Sampaikan ke pembuat tiket untuk memisahkan saat revisi berikutnya.
                      </p>
                    </div>
                  </div>
                );
              })()}

              <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <label style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
                    Description <span style={{ color: "var(--cds-support-error)" }}>*</span>
                  </label>
                  <input type="text" value={query.description}
                    onChange={(e) => updateQuery(query.id, "description", e.target.value)}
                    placeholder="What does this query do?" required
                    style={{ ...inputStyle, cursor: "text" }} />
                </div>

                {/* Query type selector */}
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <label style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
                    Query Type
                  </label>
                  <div style={{ display: "flex", gap: 0, border: "1px solid var(--cds-border-strong)", overflow: "hidden", width: "fit-content" }}>
                    {(["sql", "blob_file"] as PcrQueryType[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => updateQueryType(query.id, t)}
                        style={{
                          padding: "5px 14px",
                          fontFamily: "var(--font-mono)", fontSize: 11,
                          background: query.queryType === t ? "var(--cds-interactive)" : "var(--cds-layer-01)",
                          color: query.queryType === t ? "white" : "var(--cds-text-secondary)",
                          border: "none",
                          borderRight: t === "sql" ? "1px solid var(--cds-border-strong)" : "none",
                          cursor: "pointer",
                          transition: "all var(--tr-fast)",
                        }}
                      >
                        {t === "sql" ? "SQL" : "File / BLOB"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* SQL textarea or blob upload depending on type */}
                {query.queryType === "blob_file" ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <label style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
                      File Attachment <span style={{ color: "var(--cds-support-error)" }}>*</span>
                    </label>

                    {/* Show JIRA auto-detected badge if attachment came from JIRA */}
                    {query.attachment?.source === "jira" && (
                      <div style={{
                        display: "flex", alignItems: "center", gap: 6,
                        padding: "4px 8px",
                        background: "rgba(15,98,254,0.07)",
                        border: "1px solid rgba(15,98,254,0.25)",
                        marginBottom: 2,
                      }}>
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
                          style={{ width: 11, height: 11, color: "var(--cds-interactive)", flexShrink: 0 }}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z" />
                        </svg>
                        <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-interactive)" }}>
                          Auto-detected dari JIRA attachment — BE akan download saat eksekusi
                        </span>
                      </div>
                    )}

                    {/* Show other available JIRA attachments if query has suggestions */}
                    {(() => {
                      const sqlQuery = selectedIssue?.extractedSqlQueries.find((q2) => q2.order === query.order);
                      const extras = sqlQuery?.suggestedAttachments.filter(
                        (a) => a.id !== query.attachment?.jiraAttachmentId
                      ) ?? [];
                      if (extras.length === 0) return null;
                      return (
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
                            JIRA alternatives:
                          </span>
                          {extras.map((a) => (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => updateQueryAttachment(query.id, {
                                id: `jira-${a.id}`, filename: a.filename, mimeType: a.mimeType,
                                sizeBytes: a.sizeBytes, uploadedAt: a.createdAt, uploadedBy: a.author,
                                source: "jira", jiraAttachmentId: a.id, jiraContentUrl: a.content,
                              })}
                              style={{
                                fontFamily: "var(--font-mono)", fontSize: 10,
                                padding: "2px 8px",
                                background: "var(--cds-layer-02)",
                                border: "1px solid var(--cds-border-subtle)",
                                color: "var(--cds-interactive)",
                                cursor: "pointer",
                              }}
                            >
                              {a.filename}
                            </button>
                          ))}
                        </div>
                      );
                    })()}

                    <PcrQueryBlobField
                      attachment={query.attachment}
                      onAttachmentChange={(att) => updateQueryAttachment(query.id, att)}
                    />
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <label style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
                      SQL <span style={{ color: "var(--cds-support-error)" }}>*</span>
                    </label>
                    <textarea value={query.sqlContent}
                      onChange={(e) => updateQuery(query.id, "sqlContent", e.target.value)}
                      rows={5} required
                      style={{ ...inputStyle, fontFamily: "var(--font-mono)", fontSize: 12, lineHeight: 1.65, resize: "vertical", background: "#1e1e2e", color: "#cdd6f4", borderBottom: "1px solid var(--cds-border-strong)" }} />
                  </div>
                )}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* STEP 4 — Validate SQL → Dry Run (two sequential sub-steps) */}
      {selectedIssue && sqlQueries.length > 0 && (
        <section style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ borderLeft: "3px solid var(--cds-support-warning)", paddingLeft: 12 }}>
            <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--cds-text-primary)", margin: 0 }}>
              Step 4 — Validate &amp; Dry Run
            </h3>
            <p style={{ fontSize: 12, color: "var(--cds-text-secondary)", marginTop: 3 }}>
              Dua langkah wajib sebelum save: validasi syntax → dry run di Oracle (auto-rollback).
            </p>
          </div>

          {/* Env selector — shared antara validate dan dry run */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)" }}>
              Target env:
            </span>
            <div style={{ display: "flex", gap: 0, border: "1px solid var(--cds-border-strong)", overflow: "hidden" }}>
              {TEST_ENVS.map((env) => (
                <button
                  key={env}
                  type="button"
                  onClick={() => { setValidateEnv(env); setValidateResults(null); setDryRunResult(null); }}
                  style={{
                    padding: "5px 14px",
                    fontFamily: "var(--font-mono)", fontSize: 11,
                    background: validateEnv === env ? "var(--cds-interactive)" : "var(--cds-layer-01)",
                    color: validateEnv === env ? "white" : "var(--cds-text-secondary)",
                    border: "none",
                    borderRight: env !== "TEST_3" ? "1px solid var(--cds-border-strong)" : "none",
                    cursor: "pointer",
                    transition: "all var(--tr-fast)",
                  }}
                >
                  {PCR_ENV_LABELS[env]}
                </button>
              ))}
            </div>
          </div>

          {/* ── 4a: Validate SQL ── */}
          <div style={{ border: "1px solid var(--cds-border-subtle)", overflow: "hidden" }}>
            <div style={{
              padding: "8px 14px",
              background: "var(--cds-layer-02)",
              borderBottom: "1px solid var(--cds-border-subtle)",
              display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 11,
                  background: allValidated ? "var(--cds-support-success)" : "var(--cds-interactive)",
                  color: "white", padding: "1px 7px",
                }}>
                  4a
                </span>
                <span style={{ fontSize: 13, fontWeight: 500, color: "var(--cds-text-primary)" }}>
                  Validate SQL (EXPLAIN PLAN)
                </span>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
                  — syntax &amp; object check, tidak ada data berubah
                </span>
              </div>
              <Button
                type="button" variant="secondary" size="sm"
                loading={validating} disabled={!canValidate || validating}
                onClick={handleValidate}
              >
                {validating ? "Validating…" : validateResults ? "Re-validate" : "Validate"}
              </Button>
            </div>

            {validateError && (
              <OracleErrorBanner message={validateError} />
            )}

            {validateResults && (
              <div>
                {validateResults.map((r, i) => (
                  <div key={r.order} style={{
                    padding: "8px 14px",
                    borderTop: i > 0 ? "1px solid var(--cds-border-subtle)" : undefined,
                    borderLeft: `3px solid ${r.valid ? "var(--cds-support-success)" : "var(--cds-support-error)"}`,
                    display: "flex", flexDirection: "column", gap: 3,
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, padding: "1px 7px", background: "var(--cds-layer-02)", color: "var(--cds-text-secondary)" }}>Q{r.order}</span>
                      {r.statementType && <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>{r.statementType}</span>}
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, color: r.valid ? "var(--cds-support-success)" : "var(--cds-support-error)" }}>
                        {r.valid ? "✓ Valid" : "✗ Error"}
                      </span>
                    </div>
                    {r.errorMessage && <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-support-error)", margin: 0 }}>{r.errorMessage}</p>}
                    {r.warning && <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-support-warning)", margin: 0 }}>⚠ {r.warning}</p>}
                  </div>
                ))}
              </div>
            )}

            {!validateResults && !validateError && (
              <div style={{ padding: "10px 14px" }}>
                <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)", margin: 0 }}>
                  Klik Validate untuk memeriksa syntax dan object di Oracle.
                </p>
              </div>
            )}
          </div>

          {/* ── 4b: Dry Run — hanya aktif setelah validate lulus ── */}
          <div style={{
            border: "1px solid var(--cds-border-subtle)",
            overflow: "hidden",
            opacity: allValidated ? 1 : 0.45,
            transition: "opacity var(--tr-base)",
          }}>
            <div style={{
              padding: "8px 14px",
              background: "var(--cds-layer-02)",
              borderBottom: "1px solid var(--cds-border-subtle)",
              display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 11,
                  background: dryRunDone ? "var(--cds-support-success)" : "var(--cds-interactive)",
                  color: "white", padding: "1px 7px",
                }}>
                  4b
                </span>
                <span style={{ fontSize: 13, fontWeight: 500, color: "var(--cds-text-primary)" }}>
                  Dry Run
                </span>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
                  — execute sungguhan ke Oracle, auto-rollback setelah selesai
                </span>
              </div>
              <Button
                type="button" size="sm"
                loading={dryRunning} disabled={!canRunDryRun || dryRunning}
                onClick={handleDryRun}
                variant={autoRollback ? "secondary" : "danger"}
                leftIcon={
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 13, height: 13 }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
                  </svg>
                }
              >
                {dryRunning
                  ? (autoRollback ? "Simulating…" : "Executing…")
                  : (dryRunResult
                    ? (autoRollback ? "Re-simulate" : "Re-execute")
                    : (autoRollback ? "Run Dry Run" : "Execute & Commit")
                  )
                }
              </Button>
            </div>

            {/* Mode toggle */}
            <div style={{ padding: "8px 14px", background: "var(--cds-layer-01)", borderTop: "1px solid var(--cds-border-subtle)", display: "flex", alignItems: "center", gap: 10 }}>
              <button
                id="auto-rollback-toggle"
                type="button"
                role="switch"
                aria-checked={autoRollback}
                onClick={() => { setAutoRollback((v) => !v); setDryRunResult(null); }}
                style={{
                  width: 36, height: 20, borderRadius: 10, border: "none", cursor: "pointer",
                  background: autoRollback ? "var(--cds-support-success)" : "var(--cds-support-error)",
                  position: "relative", transition: "background 0.2s",
                  flexShrink: 0,
                }}
              >
                <span style={{
                  position: "absolute", top: 3, left: autoRollback ? 3 : 17,
                  width: 14, height: 14, borderRadius: "50%", background: "white",
                  transition: "left 0.2s",
                }} />
              </button>
              <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, color: autoRollback ? "var(--cds-support-success)" : "var(--cds-support-error)" }}>
                  {autoRollback ? "Mode: Simulasi (Auto Rollback)" : "Mode: Execute & Commit ⚠️"}
                </span>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
                  {autoRollback
                    ? "Query dijalankan lalu dibatalkan otomatis — data tidak berubah permanen."
                    : "Query akan di-COMMIT ke database Oracle. Gunakan hanya jika benar-benar yakin!"
                  }
                </span>
              </div>
            </div>

            {!allValidated && (
              <div style={{ padding: "10px 14px" }}>
                <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)", margin: 0 }}>
                  Selesaikan Validate SQL (4a) terlebih dahulu.
                </p>
              </div>
            )}

            {dryRunError && (
              <OracleErrorBanner message={dryRunError} />
            )}

            {dryRunResult && (
              <div>
                {/* Summary */}
                <div style={{
                  padding: "8px 14px",
                  background: dryRunResult.allSuccess ? "rgba(36,161,72,0.08)" : "var(--cds-tag-red-bg)",
                  borderBottom: "1px solid var(--cds-border-subtle)",
                  display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8,
                }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: dryRunResult.allSuccess ? "var(--cds-support-success)" : "var(--cds-support-error)" }}>
                    {dryRunResult.allSuccess
                      ? `✓ ${dryRunResult.results.length} query berhasil · ${dryRunResult.totalRowsAffected.toLocaleString()} rows affected`
                      : `✗ ${dryRunResult.results.filter((r) => r.status === 'failed').length} query gagal`
                    }
                  </span>
                  {dryRunResult.committed ? (
                    <span style={{
                      fontFamily: "var(--font-mono)", fontSize: 10, padding: "2px 8px",
                      background: "rgba(36,161,72,0.2)", color: "var(--cds-support-success)",
                      border: "1px solid rgba(36,161,72,0.4)",
                    }}>
                      ✓ COMMITTED
                    </span>
                  ) : (
                    <span style={{
                      fontFamily: "var(--font-mono)", fontSize: 10, padding: "2px 8px",
                      background: "rgba(255,193,7,0.15)", color: "var(--cds-support-warning)",
                      border: "1px solid rgba(255,193,7,0.3)",
                    }}>
                      ↺ ROLLED BACK
                    </span>
                  )}
                </div>
                {/* Per-query */}
                {dryRunResult.results.map((r, i) => (
                  <div key={r.order} style={{
                    borderTop: i > 0 ? "1px solid var(--cds-border-subtle)" : undefined,
                    borderLeft: `3px solid ${r.status === 'success' ? "var(--cds-support-success)" : "var(--cds-support-error)"}`,
                  }}>
                    {/* Query block header */}
                    <div style={{
                      padding: "8px 14px",
                      display: "flex", alignItems: "center", gap: 12,
                    }}>
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, padding: "1px 7px", background: "var(--cds-layer-02)", color: "var(--cds-text-secondary)" }}>Q{r.order}</span>
                      {/* Multi-statement badge */}
                      {r.statementCount > 1 && (
                        <span style={{
                          fontFamily: "var(--font-mono)", fontSize: 10, padding: "1px 7px",
                          background: "var(--cds-tag-blue-bg)", color: "var(--cds-tag-blue-text)",
                          borderRadius: 2,
                        }}>
                          {r.statementCount} statements
                        </span>
                      )}
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, color: r.status === 'success' ? "var(--cds-support-success)" : "var(--cds-support-error)" }}>
                        {r.status === 'success' ? '✓ Success' : '✗ Failed'}
                      </span>
                      {r.rowsAffected !== null && (
                        <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)" }}>
                          {r.rowsAffected.toLocaleString()} rows
                        </span>
                      )}
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>{r.durationMs}ms</span>
                    </div>

                    {r.errorMessage && !r.subStatements && (
                      <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-support-error)", margin: 0, padding: "0 14px 8px" }}>{r.errorMessage}</p>
                    )}

                    {/* Single-statement SELECT result table */}
                    {!r.subStatements && r.columns && r.rows && r.rows.length > 0 && (
                      <div style={{ margin: "0 14px 8px", overflowX: "auto", border: "1px solid var(--cds-border-subtle)" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "var(--font-mono)", fontSize: 11, textAlign: "left" }}>
                          <thead style={{ background: "var(--cds-layer-02)", borderBottom: "1px solid var(--cds-border-strong)" }}>
                            <tr>
                              {r.columns.map((col, cIdx) => (
                                <th key={cIdx} style={{ padding: "6px 10px", fontWeight: 600, color: "var(--cds-text-secondary)", whiteSpace: "nowrap" }}>{col}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {r.rows.map((row, rowIdx) => (
                              <tr key={rowIdx} style={{ borderBottom: rowIdx < r.rows!.length - 1 ? "1px solid var(--cds-border-subtle)" : "none" }}>
                                {r.columns!.map((_, cIdx) => (
                                  <td key={cIdx} style={{ padding: "6px 10px", color: "var(--cds-text-primary)", whiteSpace: "nowrap" }}>
                                    {row[cIdx] === null ? <span style={{ color: "var(--cds-text-placeholder)" }}>NULL</span> : String(row[cIdx])}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Multi-statement sub-results accordion */}
                    {r.subStatements && r.subStatements.map((sub) => {
                      const subColor =
                        sub.status === 'success' ? "var(--cds-support-success)"
                        : sub.status === 'failed' ? "var(--cds-support-error)"
                        : "var(--cds-text-placeholder)";
                      const subBg =
                        sub.status === 'success' ? "rgba(36,161,72,0.04)"
                        : sub.status === 'failed' ? "var(--cds-tag-red-bg)"
                        : "transparent";
                      return (
                        <div key={sub.subIndex} style={{
                          marginLeft: 14, marginRight: 14, marginBottom: 4,
                          borderLeft: `2px solid ${subColor}`,
                          paddingLeft: 10, paddingTop: 5, paddingBottom: 5,
                          background: subBg,
                        }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>#{sub.subIndex}</span>
                            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700, color: subColor }}>
                              {sub.status === 'success' ? '✓' : sub.status === 'failed' ? '✗' : '⊘'}
                              {' '}{sub.status.toUpperCase()}
                            </span>
                            {sub.rowsAffected !== null && (
                              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-secondary)" }}>
                                {sub.rowsAffected} rows
                              </span>
                            )}
                            {sub.status !== 'skipped' && (
                              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>{sub.durationMs}ms</span>
                            )}
                            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {sub.sqlPreview}{sub.sqlPreview.length >= 80 ? '…' : ''}
                            </span>
                          </div>
                          {sub.errorMessage && (
                            <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-support-error)", margin: "4px 0 0" }}>{sub.errorMessage}</p>
                          )}
                        </div>
                      );
                    })}
                    {/* Bottom padding when sub-statements shown */}
                    {r.subStatements && <div style={{ height: 8 }} />}
                  </div>
                ))}
              </div>
            )}
          </div>

          {queries.some((q) => q.queryType === "blob_file") && (
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)", margin: 0 }}>
              * Query bertipe File/BLOB tidak mendukung Validasi awal (EXPLAIN PLAN), namun bisa di-Dry-Run secara langsung.
            </p>
          )}
        </section>
      )}

      {/* Error */}
      {error && (
        <div style={{ padding: "10px 14px", background: "var(--cds-tag-red-bg)", borderLeft: "3px solid var(--cds-support-error)", fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-tag-red-text)" }}>
          {error}
        </div>
      )}

      {/* Actions */}
      <div style={{ display: "flex", gap: 8, paddingTop: 8, alignItems: "center" }}>
        <Button type="submit" variant="primary" loading={loading} disabled={!canSubmit}>
          Save PCR
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.push("/pcr")}>
          Cancel
        </Button>
        {sqlQueries.length > 0 && !dryRunDone && (
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
            * Selesaikan Validate (4a) dan Dry Run (4b) dulu
          </span>
        )}
      </div>
    </form>

    <ConfirmDialog
      open={confirmDialog.open}
      title={confirmDialog.title}
      message={
        <span style={{ whiteSpace: "pre-line" }}>{confirmDialog.message}</span>
      }
      variant={confirmDialog.variant}
      confirmLabel={confirmDialog.confirmLabel}
      onConfirm={() => { confirmDialog.onConfirm(); closeConfirm(); }}
      onCancel={closeConfirm}
    />
  </>
  );
}
