"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { apiPost, apiGet } from "@/lib/api-client";
import Button from "@/components/ui/Button";
import QueryResultTable from "./QueryResultTable";

type TestEnv = "TEST_1" | "TEST_2" | "TEST_3";

interface StmtResult {
  subIndex: number;
  sqlPreview: string;
  status: 'success' | 'failed' | 'skipped';
  rowsAffected: number | null;
  errorMessage: string | null;
  durationMs: number;
  columns: string[];
  rows: unknown[][];
  rowCount: number;
  truncated: boolean;
}

interface QueryResult {
  success: boolean;
  columns: string[];
  rows: unknown[][];
  rowCount: number;
  rowsAffected: number | null;
  durationMs: number;
  truncated: boolean;
  statementCount?: number;
  statementResults?: StmtResult[];
  error?: string;
}

interface Tab {
  id: string;
  title: string;
  sql: string;
  result: QueryResult | null;
  isRunning: boolean;
}

const INITIAL_TABS: Tab[] = [
  { id: "tab-1", title: "Query 1", sql: "-- Ketik SQL di sini\n-- Shift+Enter untuk menjalankan query\n\nSELECT * FROM DUAL", result: null, isRunning: false },
];

const STORAGE_KEY = "pcrad_sql_editor_state";

function loadFromStorage(): { tabs: Tab[]; activeTabId: string; selectedEnv: TestEnv; tabIdCounter: number } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Reset isRunning flag — it must never be true when loaded from storage
    const tabs = (parsed.tabs as Tab[]).map((t) => ({ ...t, isRunning: false }));
    return { ...parsed, tabs };
  } catch {
    return null;
  }
}

function saveToStorage(state: { tabs: Tab[]; activeTabId: string; selectedEnv: TestEnv; tabIdCounter: number }) {
  if (typeof window === "undefined") return;
  try {
    // Don't persist isRunning state
    const safeState = {
      ...state,
      tabs: state.tabs.map((t) => ({ ...t, isRunning: false })),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(safeState));
  } catch {
    // Ignore quota errors
  }
}

const ENV_LABELS: Record<TestEnv, string> = {
  TEST_1: "TEST 1",
  TEST_2: "TEST 2",
  TEST_3: "TEST 3",
};

const ENV_COLORS: Record<TestEnv, string> = {
  TEST_1: "var(--cds-tag-blue-bg)",
  TEST_2: "var(--cds-tag-green-bg)",
  TEST_3: "var(--cds-tag-purple-bg)",
};

const ENV_TEXT_COLORS: Record<TestEnv, string> = {
  TEST_1: "var(--cds-tag-blue-text)",
  TEST_2: "var(--cds-tag-green-text)",
  TEST_3: "var(--cds-tag-purple-text)",
};

export default function SqlEditor() {
  // Hydrate from localStorage on first render
  const saved = typeof window !== "undefined" ? loadFromStorage() : null;

  const [tabs, setTabs] = useState<Tab[]>(saved?.tabs ?? INITIAL_TABS);
  const [activeTabId, setActiveTabId] = useState<string>(saved?.activeTabId ?? "tab-1");
  const [selectedEnv, setSelectedEnv] = useState<TestEnv>(saved?.selectedEnv ?? "TEST_1");
  const [availableEnvs, setAvailableEnvs] = useState<TestEnv[]>(["TEST_1", "TEST_2", "TEST_3"]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const tabIdCounter = useRef(saved?.tabIdCounter ?? 2);

  const activeTab = tabs.find((t) => t.id === activeTabId)!;

  // Load available connections on mount
  useEffect(() => {
    apiGet<{ connections: Array<{ environment: string }> }>("/query-editor/connections")
      .then((data) => {
        const envs = data.connections.map((c) => c.environment as TestEnv);
        if (envs.length > 0) {
          setAvailableEnvs(envs);
          // Only set default env if nothing was saved
          if (!loadFromStorage()?.selectedEnv) {
            setSelectedEnv(envs[0]);
          }
        }
      })
      .catch(() => {/* fallback to defaults */});
  }, []);

  // Persist state to localStorage whenever it changes
  useEffect(() => {
    saveToStorage({ tabs, activeTabId, selectedEnv, tabIdCounter: tabIdCounter.current });
  }, [tabs, activeTabId, selectedEnv]);

  const updateActiveTab = useCallback((patch: Partial<Tab>) => {
    setTabs((prev) => prev.map((t) => (t.id === activeTabId ? { ...t, ...patch } : t)));
  }, [activeTabId]);

  /**
   * Returns the SQL that should actually be executed:
   *  1. If the textarea has a text selection → return the selected text
   *  2. Otherwise → detect which semicolon-delimited statement the cursor is inside
   */
  function getActiveStatement(): { sql: string; mode: 'selection' | 'statement' | 'all' } {
    const ta = textareaRef.current;
    const fullSql = activeTab?.sql ?? '';

    // Priority 1: User has selected some text
    if (ta && ta.selectionStart !== ta.selectionEnd) {
      const selected = fullSql.substring(ta.selectionStart, ta.selectionEnd).trim();
      if (selected) return { sql: selected, mode: 'selection' };
    }

    // Priority 2: Find the statement the cursor sits inside (split by `;`)
    if (ta) {
      const cursorPos = ta.selectionStart;
      // Split by semicolon, tracking character offsets
      const statements: Array<{ text: string; start: number; end: number }> = [];
      let start = 0;
      for (let i = 0; i <= fullSql.length; i++) {
        if (i === fullSql.length || fullSql[i] === ';') {
          const text = fullSql.substring(start, i).trim();
          if (text) statements.push({ text, start, end: i });
          start = i + 1;
        }
      }
      // Find the statement that contains cursorPos
      const match = statements.find((s) => cursorPos >= s.start && cursorPos <= s.end + 1);
      if (match) return { sql: match.text, mode: 'statement' };
    }

    // Fallback: run everything
    return { sql: fullSql.trim(), mode: 'all' };
  }

  const runQuery = useCallback(async () => {
    if (!activeTab || activeTab.isRunning) return;

    const { sql, mode } = getActiveStatement();
    if (!sql) return;

    updateActiveTab({ isRunning: true, result: null });
    try {
      const result = await apiPost<QueryResult>("/query-editor/run", {
        environment: selectedEnv,
        sql,
      });
      // Attach the mode so UI can show what was run
      updateActiveTab({ result: { ...result, _mode: mode } as QueryResult, isRunning: false });
    } catch (err) {
      updateActiveTab({
        isRunning: false,
        result: {
          success: false,
          error: err instanceof Error ? err.message : String(err),
          columns: [], rows: [], rowCount: 0, rowsAffected: null, durationMs: 0, truncated: false,
        },
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, selectedEnv, updateActiveTab]);

  // Shift+Enter shortcut handler
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && e.shiftKey) {
      e.preventDefault();
      runQuery();
    }
    // Tab key inserts spaces instead of changing focus
    if (e.key === "Tab") {
      e.preventDefault();
      const ta = textareaRef.current;
      if (!ta) return;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const val = ta.value;
      const newVal = val.substring(0, start) + "  " + val.substring(end);
      updateActiveTab({ sql: newVal });
      // Restore cursor
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 2;
          textareaRef.current.selectionEnd = start + 2;
        }
      });
    }
  }, [runQuery, updateActiveTab]);

  function addTab() {
    const id = `tab-${tabIdCounter.current++}`;
    const newTab: Tab = {
      id,
      title: `Query ${tabIdCounter.current - 1}`,
      sql: "-- Query baru\nSELECT * FROM DUAL",
      result: null,
      isRunning: false,
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(id);
  }

  function closeTab(id: string) {
    setTabs((prev) => {
      const next = prev.filter((t) => t.id !== id);
      if (next.length === 0) return prev; // keep at least one
      return next;
    });
    if (activeTabId === id) {
      const remaining = tabs.filter((t) => t.id !== id);
      if (remaining.length > 0) setActiveTabId(remaining[remaining.length - 1].id);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      {/* ── Toolbar ──────────────────────────────────── */}
      <div style={{
        display: "flex", alignItems: "center", gap: 12, padding: "8px 16px",
        background: "var(--cds-layer-02)",
        borderBottom: "1px solid var(--cds-border-subtle)",
        flexShrink: 0,
      }}>
        {/* Env selector */}
        <div style={{ display: "flex", gap: 4 }}>
          {availableEnvs.map((env) => (
            <button
              key={env}
              onClick={() => setSelectedEnv(env)}
              style={{
                padding: "4px 12px",
                border: "none",
                cursor: "pointer",
                fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700,
                borderRadius: 2,
                background: selectedEnv === env ? ENV_COLORS[env] : "transparent",
                color: selectedEnv === env ? ENV_TEXT_COLORS[env] : "var(--cds-text-placeholder)",
                outline: selectedEnv === env ? `2px solid ${ENV_TEXT_COLORS[env]}` : "none",
                transition: "all 120ms ease",
              }}
            >
              {ENV_LABELS[env]}
            </button>
          ))}
        </div>

        <div style={{ width: 1, height: 20, background: "var(--cds-border-subtle)" }} />

        {/* Run button */}
        <Button
          variant="primary"
          size="sm"
          onClick={runQuery}
          loading={activeTab?.isRunning}
          leftIcon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 13, height: 13 }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347c-.75.412-1.667-.13-1.667-.986V5.653Z" />
            </svg>
          }
        >
          Run
        </Button>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
          Shift+Enter
        </span>
        {/* Live statement counter badge */}
        {(() => {
          const sql = activeTab?.sql ?? '';
          // Quick count: count semicolons not in strings/comments (rough estimate for badge)
          // Full parse happens on server; this is just a UI hint
          const rough = sql.split(';').filter(s => s.trim()).length;
          if (rough > 1) {
            return (
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 10, padding: "2px 8px",
                background: "var(--cds-tag-blue-bg)", color: "var(--cds-tag-blue-text)",
                borderRadius: 2, marginLeft: 4,
              }}>
                ~{rough} stmts
              </span>
            );
          }
          return null;
        })()}
      </div>

      {/* ── Tab Bar ──────────────────────────────────── */}
      <div style={{
        display: "flex", alignItems: "center",
        background: "var(--cds-layer-01)",
        borderBottom: "1px solid var(--cds-border-subtle)",
        flexShrink: 0,
        overflowX: "auto",
      }}>
        {tabs.map((tab) => (
          <div
            key={tab.id}
            onClick={() => setActiveTabId(tab.id)}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "7px 14px",
              cursor: "pointer", userSelect: "none",
              fontFamily: "var(--font-mono)", fontSize: 11,
              borderRight: "1px solid var(--cds-border-subtle)",
              background: tab.id === activeTabId ? "var(--cds-layer-02)" : "transparent",
              color: tab.id === activeTabId ? "var(--cds-text-primary)" : "var(--cds-text-secondary)",
              borderBottom: tab.id === activeTabId ? "2px solid var(--cds-interactive)" : "2px solid transparent",
              flexShrink: 0,
            }}
          >
            {/* Running indicator */}
            {tab.isRunning && (
              <svg className="animate-spin" style={{ width: 10, height: 10 }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            )}
            {/* Result indicator dot */}
            {!tab.isRunning && tab.result && (
              <span style={{
                width: 6, height: 6, borderRadius: "50%",
                background: tab.result.success ? "var(--cds-support-success)" : "var(--cds-support-error)",
                flexShrink: 0,
              }} />
            )}
            {tab.title}
            {/* Close button — don't show if only 1 tab */}
            {tabs.length > 1 && (
              <button
                onClick={(e) => { e.stopPropagation(); closeTab(tab.id); }}
                style={{
                  background: "none", border: "none", cursor: "pointer",
                  color: "var(--cds-text-placeholder)", padding: "0 2px", lineHeight: 1,
                  fontSize: 12, borderRadius: 2,
                }}
              >×</button>
            )}
          </div>
        ))}
        {/* Add tab button */}
        <button
          onClick={addTab}
          title="Buka tab query baru"
          style={{
            background: "none", border: "none", cursor: "pointer",
            padding: "7px 12px", color: "var(--cds-text-placeholder)",
            fontSize: 18, lineHeight: 1,
          }}
        >+</button>
      </div>

      {/* ── Main Panel: Editor + Result ──────────────── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* SQL Textarea */}
        <div style={{ flex: "0 0 240px", position: "relative", overflow: "hidden" }}>
          {/* Line numbers */}
          <div style={{
            position: "absolute", left: 0, top: 0, bottom: 0,
            width: 40, padding: "12px 0",
            background: "var(--cds-layer-03)",
            borderRight: "1px solid var(--cds-border-subtle)",
            display: "flex", flexDirection: "column", alignItems: "center",
            overflow: "hidden", userSelect: "none",
          }}>
            {(activeTab?.sql ?? "").split("\n").map((_, i) => (
              <span key={i} style={{
                fontFamily: "var(--font-mono)", fontSize: 12, lineHeight: "22px",
                color: "var(--cds-text-placeholder)",
              }}>{i + 1}</span>
            ))}
          </div>

          <textarea
            ref={textareaRef}
            id="sql-editor-textarea"
            value={activeTab?.sql ?? ""}
            onChange={(e) => updateActiveTab({ sql: e.target.value })}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            placeholder="Ketik SQL di sini..."
            style={{
              position: "absolute", inset: 0, paddingLeft: 52, paddingTop: 12, paddingRight: 16, paddingBottom: 12,
              background: "var(--cds-layer-01)",
              color: "var(--cds-text-primary)",
              fontFamily: "var(--font-mono)", fontSize: 13, lineHeight: "22px",
              border: "none", outline: "none", resize: "none",
              width: "100%", height: "100%",
              boxSizing: "border-box",
            }}
          />
        </div>

        {/* Divider */}
        <div style={{ height: 4, background: "var(--cds-layer-03)", borderTop: "1px solid var(--cds-border-subtle)", borderBottom: "1px solid var(--cds-border-subtle)", flexShrink: 0 }} />

        {/* Result Panel */}
        <div style={{ flex: 1, overflow: "hidden", background: "var(--cds-layer-01)" }}>
          {activeTab?.isRunning && (
            <div style={{ padding: 24, display: "flex", alignItems: "center", gap: 10, color: "var(--cds-text-placeholder)", fontFamily: "var(--font-mono)", fontSize: 12 }}>
              <svg className="animate-spin" style={{ width: 16, height: 16 }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Menjalankan query...
            </div>
          )}
          {!activeTab?.isRunning && !activeTab?.result && (
            <div style={{ padding: 24, color: "var(--cds-text-placeholder)", fontFamily: "var(--font-mono)", fontSize: 12 }}>
              Tekan <kbd style={{ background: "var(--cds-layer-02)", padding: "2px 6px", borderRadius: 3, border: "1px solid var(--cds-border-subtle)" }}>Shift</kbd>
              {" + "}
              <kbd style={{ background: "var(--cds-layer-02)", padding: "2px 6px", borderRadius: 3, border: "1px solid var(--cds-border-subtle)" }}>Enter</kbd>
              {" "}untuk menjalankan query.
            </div>
          )}
          {!activeTab?.isRunning && activeTab?.result && !activeTab.result.success && (
            <div style={{
              margin: 16, padding: "12px 16px",
              background: "var(--cds-tag-red-bg)", border: "1px solid var(--cds-support-error)",
              borderRadius: 4,
            }}>
              <p style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: 11, color: "var(--cds-support-error)", margin: "0 0 6px" }}>
                ❌ Query Error
              </p>
              <pre style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-primary)", whiteSpace: "pre-wrap", wordBreak: "break-all", margin: 0 }}>
                {activeTab.result.error}
              </pre>
            </div>
          )}
          {!activeTab?.isRunning && activeTab?.result && activeTab.result.success && (
            <>
              {/* Multi-statement result panel */}
              {activeTab.result.statementResults && activeTab.result.statementResults.length > 0 ? (
                <div style={{ overflow: "auto", flex: 1 }}>
                  {/* Summary bar */}
                  <div style={{
                    padding: "6px 14px",
                    background: "var(--cds-layer-02)",
                    borderBottom: "1px solid var(--cds-border-subtle)",
                    display: "flex", alignItems: "center", gap: 14, flexShrink: 0,
                  }}>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700,
                      color: activeTab.result.success ? "var(--cds-support-success)" : "var(--cds-support-error)" }}>
                      {activeTab.result.success ? '✓' : '✗'} {activeTab.result.statementCount} statements
                    </span>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)" }}>
                      {activeTab.result.rowsAffected?.toLocaleString() ?? 0} rows affected
                    </span>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
                      {activeTab.result.durationMs}ms total
                    </span>
                    <span style={{
                      fontFamily: "var(--font-mono)", fontSize: 10, padding: "2px 8px",
                      background: "rgba(255,193,7,0.15)", color: "var(--cds-support-warning)",
                      border: "1px solid rgba(255,193,7,0.3)",
                    }}>↺ ROLLED BACK</span>
                  </div>
                  {/* Per-statement rows */}
                  {activeTab.result.statementResults.map((sub) => {
                    const subColor =
                      sub.status === 'success' ? "var(--cds-support-success)"
                      : sub.status === 'failed' ? "var(--cds-support-error)"
                      : "var(--cds-text-placeholder)";
                    return (
                      <div key={sub.subIndex} style={{
                        padding: "7px 14px",
                        borderBottom: "1px solid var(--cds-border-subtle)",
                        borderLeft: `3px solid ${subColor}`,
                        background: sub.status === 'failed' ? "var(--cds-tag-red-bg)" : "transparent",
                        display: "flex", flexDirection: "column", gap: 3,
                      }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                          <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>#{sub.subIndex}</span>
                          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: subColor }}>
                            {sub.status === 'success' ? '✓ OK' : sub.status === 'failed' ? '✗ FAILED' : '⊘ SKIPPED'}
                          </span>
                          {sub.rowsAffected !== null && (
                            <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)" }}>{sub.rowsAffected} rows</span>
                          )}
                          {sub.status !== 'skipped' && (
                            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>{sub.durationMs}ms</span>
                          )}
                          <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)",
                            flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {sub.sqlPreview}{sub.sqlPreview.length >= 80 ? '…' : ''}
                          </span>
                        </div>
                        {sub.errorMessage && (
                          <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-support-error)", margin: 0 }}>{sub.errorMessage}</p>
                        )}
                        {/* SELECT result table for this sub-statement */}
                        {sub.columns && sub.columns.length > 0 && sub.rows.length > 0 && (
                          <div style={{ marginTop: 4, overflowX: "auto", border: "1px solid var(--cds-border-subtle)" }}>
                            <table style={{ borderCollapse: "collapse", fontFamily: "var(--font-mono)", fontSize: 11 }}>
                              <thead style={{ background: "var(--cds-layer-03)" }}>
                                <tr>{sub.columns.map((c, ci) => <th key={ci} style={{ padding: "5px 10px", textAlign: "left", fontWeight: 700, color: "var(--cds-text-secondary)", borderBottom: "1px solid var(--cds-border-subtle)", whiteSpace: "nowrap" }}>{c}</th>)}</tr>
                              </thead>
                              <tbody>
                                {sub.rows.map((row, ri) => (
                                  <tr key={ri} style={{ background: ri % 2 === 0 ? "var(--cds-layer-01)" : "var(--cds-layer-02)" }}>
                                    {(row as unknown[]).map((cell, ci) => (
                                      <td key={ci} style={{ padding: "4px 10px", color: cell === null ? "var(--cds-text-placeholder)" : "var(--cds-text-primary)", fontStyle: cell === null ? "italic" : "normal", borderBottom: "1px solid var(--cds-border-subtle)", whiteSpace: "nowrap" }}>
                                        {cell === null ? "NULL" : String(cell)}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Single-statement result (existing behavior) */
                <QueryResultTable
                  columns={activeTab.result.columns}
                  rows={activeTab.result.rows}
                  rowCount={activeTab.result.rowCount}
                  rowsAffected={activeTab.result.rowsAffected}
                  durationMs={activeTab.result.durationMs}
                  truncated={activeTab.result.truncated}
                  mode={(activeTab.result as QueryResult & { _mode?: 'selection' | 'statement' | 'all' })._mode}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
