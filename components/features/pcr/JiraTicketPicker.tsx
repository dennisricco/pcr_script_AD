"use client";

/**
 * JiraTicketPicker — search and select a JIRA PCR issue to base a new PCR on.
 *
 * Flow:
 *  1. User types a ticket key or keyword
 *  2. Component debounces and calls searchJiraPcrIssues (real BE proxy)
 *  3. Results shown as selectable cards with extracted SQL preview
 *  4. User selects one → parent receives JiraIssueMapped
 */

import { useState, useEffect, useRef } from "react";
import type { JiraIssueMapped } from "@/types/jira-pcr.types";
import type { JiraRateLimitError } from "@/types/pcr.types";
import { searchJiraPcrIssues, getJiraPcrIssue, JIRA_SEARCH_MIN_CHARS, JIRA_POLL_INTERVAL_MS } from "@/services/jira-pcr.service";
import { formatDateTime } from "@/lib/formatters";
import JiraRateLimitBanner from "@/components/features/pcr/JiraRateLimitBanner";

interface JiraTicketPickerProps {
  selected: JiraIssueMapped | null;
  onSelect: (issue: JiraIssueMapped | null) => void;
}

export default function JiraTicketPicker({ selected, onSelect }: JiraTicketPickerProps) {
  const [query,   setQuery]   = useState("");
  const [results, setResults] = useState<JiraIssueMapped[]>([]);
  const [loading, setLoading] = useState(false);
  const [open,    setOpen]    = useState(false);
  const [rateLimitError, setRateLimitError] = useState<JiraRateLimitError | null>(null);
  const debounceRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const pollRef      = useRef<ReturnType<typeof setInterval> | null>(null);

  // Live-sync state — shown in UI when selected ticket is being kept fresh
  const [lastSyncedAt,   setLastSyncedAt]   = useState<Date | null>(null);
  const [autoRefreshing, setAutoRefreshing] = useState(false);

  // Debounced search — fires on empty (recent tickets) or when >= min chars
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    
    const cleanQuery = query.trim();
    if (cleanQuery.length > 0 && cleanQuery.length < JIRA_SEARCH_MIN_CHARS) {
      setResults([]);
      setOpen(false);
      return;
    }

    // Don't auto-fetch empty query on mount unless input is focused
    // But since we don't track focus perfectly here, we'll let it fetch 
    // when user clicks the input (handled by onFocus in the input)
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await searchJiraPcrIssues(query);
        setResults(res);
        // Auto-open dropdown jika user sedang mengetik query.
        // Jika query kosong (pre-fetch default), dropdown tidak auto-buka sampai di-klik.
        if (cleanQuery.length > 0) {
          setOpen(true);
        }
      } catch (err) {
        // Check if it's a rate limit error
        const apiErr = err as { status?: number };
        if (apiErr?.status === 429) {
          setRateLimitError({ type: "RATE_LIMIT", message: "JIRA rate limit reached. Try again in a moment." } as unknown as JiraRateLimitError);
        }
      } finally {
        setLoading(false);
      }
    }, 350);

    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  // Close dropdown on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const [loadingDetail, setLoadingDetail] = useState(false);

  async function handleSelect(issue: JiraIssueMapped) {
    // Pass partial data dulu agar UI responsif
    onSelect(issue);
    setQuery("");
    setOpen(false);

    // Lalu fetch full detail — quicksearch hanya punya summary & key
    setLoadingDetail(true);
    try {
      const full = await getJiraPcrIssue(issue.key);
      onSelect(full);
    } catch {
      // Gagal fetch detail — tetap pakai partial data dari quicksearch
    } finally {
      setLoadingDetail(false);
    }
  }

  // ── Auto-poll selected ticket from Jira every 60 seconds ──────────────────
  // When a ticket is selected, poll Jira directly (bypassing cache) so any
  // updates to the ticket in Jira are reflected here without user action.
  useEffect(() => {
    // Clear any previous poll
    if (pollRef.current) clearInterval(pollRef.current);

    if (!selected) {
      setLastSyncedAt(null);
      return;
    }

    // Record initial fetch time
    setLastSyncedAt(new Date());

    pollRef.current = setInterval(async () => {
      setAutoRefreshing(true);
      try {
        const fresh = await getJiraPcrIssue(selected.key, true); // bypass cache
        // Only update if Jira's updatedAt is newer than what we have
        if (fresh.updatedAt && selected.updatedAt && fresh.updatedAt !== selected.updatedAt) {
          onSelect(fresh);
        }
        setLastSyncedAt(new Date());
      } catch {
        // Silently ignore poll errors — don't disrupt the user
      } finally {
        setAutoRefreshing(false);
      }
    }, JIRA_POLL_INTERVAL_MS);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.key]); // re-setup only when key changes, not on every `selected` object change

  function handleClear() {
    onSelect(null);
    setQuery("");
  }

  const priorityColor: Record<string, string> = {
    Highest: "var(--cds-support-error)",
    High:    "var(--cds-support-warning)",
    Medium:  "var(--cds-interactive)",
    Low:     "var(--cds-text-placeholder)",
    Lowest:  "var(--cds-text-placeholder)",
  };

  return (
    <div ref={containerRef} style={{ position: "relative" }}>
      {/* Rate limit banner — shown above search when applicable */}
      {!selected && rateLimitError && (
        <div style={{ marginBottom: 6 }}>
          <JiraRateLimitBanner
            error={rateLimitError}
            cacheInfo={null}
            onRetryReady={() => setRateLimitError(null)}
          />
        </div>
      )}
      {/* Selected ticket display */}
      {selected ? (
        <div style={{
          border: "1px solid var(--cds-border-subtle)",
          background: "var(--cds-layer-01)",
          padding: "12px 14px",
          display: "flex", flexDirection: "column", gap: 8,
        }}>
          {/* Header */}
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 700, color: "var(--cds-interactive)" }}>
                {selected.key}
              </span>
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 10,
                padding: "1px 7px",
                background: "var(--cds-tag-blue-bg)",
                color: "var(--cds-tag-blue-text)",
              }}>
                {selected.issuetype}
              </span>
              <span style={{ fontSize: 11, color: priorityColor[selected.priority] ?? "var(--cds-text-placeholder)", fontFamily: "var(--font-mono)" }}>
                ● {selected.priority}
              </span>
              {/* Live sync indicator */}
              {autoRefreshing ? (
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)", display: "flex", alignItems: "center", gap: 3 }}>
                  <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: "var(--cds-interactive)", animation: "pulse 1s infinite" }} />
                  syncing…
                </span>
              ) : lastSyncedAt ? (
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-support-success)", display: "flex", alignItems: "center", gap: 3 }} title={`Last synced: ${lastSyncedAt.toLocaleTimeString()}`}>
                  <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: "var(--cds-support-success)" }} />
                  live
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={handleClear}
              style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-support-error)", background: "none", border: "none", cursor: "pointer", flexShrink: 0 }}
            >
              Change
            </button>
          </div>

          {/* Summary */}
          <p style={{ fontSize: 13, color: "var(--cds-text-primary)", margin: 0, fontWeight: 500, lineHeight: 1.4 }}>
            {selected.summary}
          </p>

          {/* Loading detail indicator */}
          {loadingDetail && (
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)", margin: 0 }}>
              ⟳ Fetching full ticket detail…
            </p>
          )}

          {/* Meta row */}
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            {selected.assignee && (
              <MetaChip label="Assignee" value={`@${selected.assignee}`} mono />
            )}
            {selected.reporter && (
              <MetaChip label="Reporter" value={`@${selected.reporter}`} mono />
            )}
            <MetaChip label="Status" value={selected.status} />
            <MetaChip label="Created" value={formatDateTime(selected.createdAt)} mono />
          </div>

          {/* Labels */}
          {selected.labels.length > 0 && (
            <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
              {selected.labels.map((label) => (
                <span key={label} style={{
                  fontFamily: "var(--font-mono)", fontSize: 10,
                  padding: "1px 7px",
                  background: "var(--cds-layer-02)",
                  color: "var(--cds-text-secondary)",
                }}>
                  {label}
                </span>
              ))}
            </div>
          )}

          {/* Extracted SQL preview */}
          {selected.extractedSqlQueries.length > 0 && (
            <div style={{ marginTop: 4 }}>
              <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-support-success)", marginBottom: 6 }}>
                ✓ {selected.extractedSqlQueries.length} SQL query detected from description
                {selected.extractedSqlQueries.some((q) => q.requiresBlob) && (
                  <span style={{ color: "var(--cds-support-warning)", marginLeft: 8 }}>
                    · {selected.extractedSqlQueries.filter((q) => q.requiresBlob).length} requires BLOB
                  </span>
                )}
              </p>
              {selected.extractedSqlQueries.map((q) => (
                <div key={q.order} style={{
                  background: "#1e1e2e",
                  padding: "8px 12px",
                  marginBottom: 4,
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    {q.contextLabel && (
                      <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "#888", margin: 0 }}>
                        -- {q.contextLabel}
                      </p>
                    )}
                    {q.requiresBlob && (
                      <span style={{
                        fontFamily: "var(--font-mono)", fontSize: 9,
                        padding: "1px 6px",
                        background: "rgba(250,166,26,0.15)", color: "#faa61a",
                      }}>
                        EMPTY_BLOB() · file required
                      </span>
                    )}
                    {q.hasMultipleStatements && (
                      <span style={{
                        fontFamily: "var(--font-mono)", fontSize: 9,
                        padding: "1px 6px",
                        background: "rgba(218,30,40,0.12)", color: "var(--cds-support-error)",
                      }}>
                        ⚠ multiple statements in 1 block
                      </span>
                    )}
                    {q.suggestedAttachments.length > 0 && (
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "#5dd6f8" }}>
                        → matched: {q.suggestedAttachments.map((a) => a.filename).join(", ")}
                      </span>
                    )}
                  </div>
                  <pre style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "#cdd6f4", margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
                    {q.sqlContent}
                  </pre>
                </div>
              ))}
            </div>
          )}

          {/* JIRA Attachments */}
          {selected.attachments.length > 0 && (
            <div style={{ marginTop: 4 }}>
              <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", marginBottom: 6 }}>
                {selected.attachments.length} attachment dari JIRA
              </p>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {selected.attachments.map((att) => (
                  <div key={att.id} style={{
                    display: "flex", alignItems: "center", gap: 6,
                    padding: "4px 8px",
                    background: "var(--cds-layer-02)",
                    border: "1px solid var(--cds-border-subtle)",
                  }}>
                    {att.mimeType.startsWith("image/") ? (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
                        style={{ width: 11, height: 11, color: "var(--cds-interactive)", flexShrink: 0 }}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
                        style={{ width: 11, height: 11, color: "var(--cds-text-placeholder)", flexShrink: 0 }}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="m18.375 12.739-7.693 7.693a4.5 4.5 0 0 1-6.364-6.364l10.94-10.94A3 3 0 1 1 19.5 7.372L8.552 18.32m.009-.01-.01.01m5.699-9.941-7.81 7.81a1.5 1.5 0 0 0 2.112 2.13" />
                      </svg>
                    )}
                    <div>
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-secondary)" }}>
                        {att.filename}
                      </span>
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--cds-text-placeholder)", marginLeft: 6 }}>
                        {(att.sizeBytes / 1024).toFixed(0)}KB
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <p style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--cds-text-placeholder)", marginTop: 4 }}>
                File didownload BE saat eksekusi menggunakan JIRA service token
              </p>
            </div>
          )}

          {selected.extractedSqlQueries.length === 0 && (
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-support-warning)" }}>
              ⚠ No SQL blocks detected in description. You can add queries manually below.
            </p>
          )}
        </div>
      ) : (
        /* Search input */
        <div style={{ position: "relative" }}>
          <input
            type="search"
            placeholder="Ketik ID Tiket (MAV-123) atau Judul..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            disabled={!!rateLimitError}
            style={{
              width: "100%", height: 36, padding: "0 12px",
              fontFamily: "var(--font-sans)", fontSize: 13,
              color: "var(--cds-text-primary)",
              background: rateLimitError ? "var(--cds-layer-02)" : "var(--cds-layer-01)",
              border: "none", borderBottom: "1px solid var(--cds-border-strong)",
              outline: "none",
              opacity: rateLimitError ? 0.5 : 1,
              cursor: rateLimitError ? "not-allowed" : "text",
            }}
          />
          {loading && (
            <div style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)" }}>
              <svg className="animate-spin" style={{ width: 14, height: 14, color: "var(--cds-interactive)" }}
                xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          )}
          {/* Min-char hint — shown while typing but under threshold */}
          {query.trim().length > 0 && query.trim().length < JIRA_SEARCH_MIN_CHARS && (
            <p style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              color: "var(--cds-text-placeholder)",
              padding: "4px 2px", margin: 0,
            }}>
              Ketik minimal {JIRA_SEARCH_MIN_CHARS} karakter untuk mulai search
            </p>
          )}
        </div>
      )}

      {/* Dropdown results */}
      {open && results.length > 0 && !selected && (
        <ul
          role="listbox"
          style={{
            position: "absolute", top: "calc(100% + 2px)", left: 0, right: 0,
            zIndex: 100,
            background: "var(--cds-layer-01)",
            border: "1px solid var(--cds-border-strong)",
            borderTop: "2px solid var(--cds-interactive)",
            boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
            maxHeight: 360, overflowY: "auto",
            padding: 0, margin: 0, listStyle: "none",
          }}
        >
          {query.trim() === "" && (
            <li style={{ padding: "8px 14px", background: "var(--cds-layer-02)", borderBottom: "1px solid var(--cds-border-subtle)" }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, color: "var(--cds-text-secondary)", letterSpacing: "0.05em", textTransform: "uppercase" }}>
                🕒 {results.length} Tiket PCR JIRA Terakhir
              </span>
            </li>
          )}
          {results.map((issue) => (
            <li
              key={issue.id}
              role="option"
              aria-selected={false}
              onClick={() => handleSelect(issue)}
              style={{
                padding: "10px 14px",
                cursor: "pointer",
                borderBottom: "1px solid var(--cds-border-subtle)",
                transition: "background var(--tr-fast)",
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-hover)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = ""; }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: "var(--cds-interactive)" }}>
                  {issue.key}
                </span>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, padding: "1px 6px", background: "var(--cds-tag-blue-bg)", color: "var(--cds-tag-blue-text)" }}>
                  {issue.issuetype}
                </span>
                {issue.extractedSqlQueries.length > 0 && (
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--cds-support-success)" }}>
                    {issue.extractedSqlQueries.length} SQL
                  </span>
                )}
              </div>
              <p style={{ fontSize: 12, color: "var(--cds-text-primary)", margin: 0, lineHeight: 1.35 }}>
                {issue.summary}
              </p>
              <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)", margin: "3px 0 0" }}>
                {issue.status} · {issue.priority} · {issue.assignee ?? "Unassigned"}
              </p>
            </li>
          ))}
        </ul>
      )}

      {open && results.length === 0 && !loading && query.trim() && (
        <div style={{
          position: "absolute", top: "calc(100% + 2px)", left: 0, right: 0,
          zIndex: 100, padding: "16px 14px",
          background: "var(--cds-layer-01)", border: "1px solid var(--cds-border-strong)",
          fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)",
        }}>
          No PCR tickets found for "{query}"
        </div>
      )}
    </div>
  );
}

function MetaChip({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--cds-text-placeholder)", letterSpacing: "0.06em", textTransform: "uppercase", marginRight: 4 }}>
        {label}:
      </span>
      <span style={{ fontFamily: mono ? "var(--font-mono)" : "var(--font-sans)", fontSize: 11, color: "var(--cds-text-secondary)" }}>
        {value}
      </span>
    </div>
  );
}
