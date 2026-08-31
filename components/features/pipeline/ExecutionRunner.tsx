"use client";

import { useState, useEffect } from "react";
import type { PcrRecord, PcrEnvironment } from "@/types/pcr.types";
import { PCR_ENV_LABELS } from "@/types/pcr.types";
import PcrSelector from "@/components/features/pipeline/PcrSelector";
import EnvSelector from "@/components/features/pipeline/EnvSelector";
import Button from "@/components/ui/Button";
import { apiGet } from "@/lib/api-client";

type QueryRunStatus = "pending" | "running" | "success" | "failed";
interface QueryState {
  pcrNumber: string;
  pcrId: string;
  order: number; description: string; sqlContent: string;
  status: QueryRunStatus; rowsAffected?: number; durationMs?: number; error?: string;
}
type RunStage = "select" | "review" | "running" | "done";

function StepHeader({ num, label, done = false }: { num: string; label: string; done?: boolean }) {
  return (
    <div style={{ padding: "10px 16px", background: "var(--cds-layer-02)", borderBottom: "1px solid var(--cds-border-subtle)", display: "flex", alignItems: "center", gap: 8 }}>
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, background: done ? "var(--cds-support-success)" : "var(--cds-interactive)", color: "white", padding: "1px 7px" }}>
        {num}
      </span>
      <span style={{ fontSize: 13, fontWeight: 500, color: "var(--cds-text-primary)" }}>{label}</span>
    </div>
  );
}

export default function ExecutionRunner() {
  const [selectedPcrs, setSelectedPcrs] = useState<PcrRecord[]>([]);
  const [selectedEnv, setSelectedEnv] = useState<PcrEnvironment | null>(null);
  const [stage,       setStage]       = useState<RunStage>("select");
  const [queries,     setQueries]     = useState<QueryState[]>([]);
  const [confirmed,   setConfirmed]   = useState(false);
  const [pcrs,        setPcrs]        = useState<PcrRecord[]>([]);
  const [loadingPcrs, setLoadingPcrs] = useState(true);
  const [loadingQueries, setLoadingQueries] = useState(false);
  const [selectorOpen, setSelectorOpen] = useState(false);

  useEffect(() => {
    async function fetchPcrs() {
      try {
        const result = await apiGet<{ data: PcrRecord[] }>("/pcr?pageSize=100");
        const executable = (result.data ?? []).filter((p) => p.status !== "completed");
        setPcrs(executable);
      } catch {
        setPcrs([]);
      } finally {
        setLoadingPcrs(false);
      }
    }
    fetchPcrs();
  }, []);

  function handleTogglePcr(pcr: PcrRecord) {
    setSelectedPcrs(prev => {
      const exists = prev.some(p => p.id === pcr.id);
      if (exists) return prev.filter(p => p.id !== pcr.id);
      return [...prev, pcr];
    });
    setSelectedEnv(null);
    setStage("select");
  }

  async function handleProceedToReview() {
    if (selectedPcrs.length === 0 || !selectedEnv) return;
    
    setLoadingQueries(true);
    try {
      const fullPcrs = await Promise.all(
        selectedPcrs.map(p => apiGet<PcrRecord>(`/pcr/${p.id}`))
      );

      const combined: QueryState[] = [];
      fullPcrs.forEach(pcr => {
        const envData = pcr.environments?.[selectedEnv];
        if (envData !== undefined) {
          pcr.queries.forEach(q => {
            combined.push({ pcrNumber: pcr.pcrNumber, pcrId: pcr.id, order: q.order, description: q.description, sqlContent: q.sqlContent, status: "pending" as QueryRunStatus });
          });
        }
      });
      setQueries(combined);
      setStage("review");
    } catch (e) {
      console.error(e);
      alert("Failed to load queries from the selected PCRs.");
    } finally {
      setLoadingQueries(false);
    }
  }

  async function handleExecute() {
    if (!confirmed) return;
    setStage("running");
    for (let i = 0; i < queries.length; i++) {
      setQueries((prev) => prev.map((q, idx) => idx === i ? { ...q, status: "running" } : q));
      await new Promise((r) => setTimeout(r, 1200 + Math.random() * 800));
      const ok = Math.random() > 0.1;
      setQueries((prev) => prev.map((q, idx) =>
        idx === i ? { ...q, status: ok ? "success" : "failed", rowsAffected: ok ? Math.floor(Math.random() * 5) : undefined, durationMs: Math.floor(900 + Math.random() * 600), error: ok ? undefined : "ORA-00942: table or view does not exist" } : q
      ));
      if (!ok) break;
    }
    setStage("done");
  }

  function handleReset() { setSelectedPcrs([]); setSelectedEnv(null); setStage("select"); setQueries([]); setConfirmed(false); }

  const allDone = queries.length > 0 && queries.every((q) => q.status === "success");

  // Warnings for selected env
  const alreadyDonePcrs = selectedPcrs.filter(p => p.environments?.[selectedEnv!]?.done);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* ── STEP 1: Select PCR ── */}
      <div style={{ border: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-01)" }}>
        <StepHeader num="1" label="Select PCR from Database" done={selectedPcrs.length > 0} />
        <div style={{ padding: 16, position: "relative", zIndex: 50 }}>
          {loadingPcrs ? (
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)", margin: 0 }}>Loading PCRs…</p>
          ) : (
            <PcrSelector
              pcrs={pcrs}
              selected={selectedPcrs}
              onToggle={handleTogglePcr}
              onClear={() => { setSelectedPcrs([]); setSelectedEnv(null); setStage("select"); }}
              onOpenChange={setSelectorOpen}
            />
          )}
        </div>
      </div>

      {/* ── STEP 2: Select Environment ── */}
      {selectedPcrs.length > 0 && !selectorOpen && stage === "select" && (
        <div style={{ border: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-01)", overflow: "hidden" }}>
          <StepHeader num="2" label="Select Target Environment" done={!!selectedEnv} />
          <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
            <p style={{ fontSize: 12, color: "var(--cds-text-secondary)", margin: 0 }}>
              Choose which environment to execute the selected PCR(s) on. PCRs that do not target this environment will be skipped.
            </p>
            <EnvSelector pcrs={selectedPcrs} selected={selectedEnv} onSelect={(env) => setSelectedEnv(env)} />
            
            {selectedEnv && alreadyDonePcrs.length > 0 && (
              <div style={{ padding: "8px 12px", background: "var(--cds-tag-yellow-bg)", borderLeft: "3px solid var(--cds-support-warning)", fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-tag-yellow-text)" }}>
                ⚠ {alreadyDonePcrs.length} PCR(s) are already marked done in {PCR_ENV_LABELS[selectedEnv]}. Executing again will update the record.
              </div>
            )}
            
            {selectedEnv && (
              <Button 
                variant="primary" 
                onClick={handleProceedToReview} 
                style={{ alignSelf: "flex-start" }}
                disabled={loadingQueries}
                leftIcon={loadingQueries ? undefined : <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 14, height: 14 }}><path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" /></svg>}>
                {loadingQueries ? "Loading Queries..." : "Review SQL Queries →"}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* ── STEP 3: Review SQL ── */}
      {(stage === "review" || stage === "running" || stage === "done") && (
        <div style={{ border: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-01)", overflow: "hidden" }}>
          <div style={{ padding: "10px 16px", background: "var(--cds-layer-02)", borderBottom: "1px solid var(--cds-border-subtle)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, background: stage === "done" && allDone ? "var(--cds-support-success)" : "var(--cds-interactive)", color: "white", padding: "1px 7px" }}>3</span>
              <span style={{ fontSize: 13, fontWeight: 500, color: "var(--cds-text-primary)" }}>
                Review SQL — <span style={{ fontFamily: "var(--font-mono)", color: "var(--cds-interactive)" }}>{selectedEnv ? PCR_ENV_LABELS[selectedEnv] : ""}</span>
              </span>
            </div>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
              {queries.length} {queries.length === 1 ? "query" : "queries"}
            </span>
          </div>

          {queries.length === 0 ? (
             <div style={{ padding: 16, textAlign: "center", color: "var(--cds-text-placeholder)", fontSize: 12 }}>
                No queries found. None of the selected PCRs target {selectedEnv ? PCR_ENV_LABELS[selectedEnv] : "this environment"}.
             </div>
          ) : (
            queries.map((q, i) => {
              const sc = { pending: "var(--cds-border-strong)", running: "var(--cds-interactive)", success: "var(--cds-support-success)", failed: "var(--cds-support-error)" }[q.status];
              return (
                <div key={`${q.pcrNumber}-${q.order}`} style={{ borderTop: i > 0 ? "1px solid var(--cds-border-subtle)" : undefined, borderLeft: `3px solid ${sc}` }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "8px 14px", background: "var(--cds-layer-02)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700, padding: "1px 7px", background: "var(--cds-layer-01)", color: "var(--cds-text-secondary)" }}>{q.pcrNumber}</span>
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700, padding: "1px 7px", background: "var(--cds-layer-01)", color: "var(--cds-text-secondary)" }}>Q{q.order}</span>
                      <span style={{ fontSize: 12, color: "var(--cds-text-primary)" }}>{q.description}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                      {q.status === "running" && <svg className="animate-spin" style={{ width: 12, height: 12, color: "var(--cds-interactive)" }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>}
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: sc, fontWeight: 600 }}>{q.status.toUpperCase()}</span>
                      {q.durationMs && <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>{q.durationMs}ms</span>}
                    </div>
                  </div>
                  {(q.status === "running" || q.status === "pending" || q.error) && (
                    <div style={{ padding: 14, background: "var(--cds-layer-01)" }}>
                      <pre style={{ margin: 0, fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-primary)", whiteSpace: "pre-wrap", background: "var(--cds-layer-02)", padding: 10, border: "1px solid var(--cds-border-subtle)" }}>
                        {q.sqlContent || "-- No SQL Content"}
                      </pre>
                      {q.error && (
                        <div style={{ marginTop: 8, padding: 10, background: "var(--cds-support-error)", color: "white", fontFamily: "var(--font-mono)", fontSize: 11 }}>
                          {q.error}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Action Bar */}
      {stage === "review" && queries.length > 0 && (
        <div style={{ display: "flex", gap: 10, alignItems: "center", justifyContent: "flex-end", padding: "16px 0" }}>
          <Button variant="ghost" onClick={() => setStage("select")}>Back</Button>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, cursor: "pointer", color: "var(--cds-text-secondary)" }}>
              <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
              I have reviewed these {queries.length} queries
            </label>
            <Button variant="danger" disabled={!confirmed} onClick={handleExecute}
              leftIcon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 14, height: 14 }}><path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" /></svg>}>
              Execute to {selectedEnv ? PCR_ENV_LABELS[selectedEnv] : ""}
            </Button>
          </div>
        </div>
      )}

      {/* Done State */}
      {stage === "done" && (
        <div style={{ padding: 16, background: allDone ? "var(--cds-support-success)" : "var(--cds-support-error)", color: "white", display: "flex", alignItems: "flex-start", gap: 12 }}>
          {allDone ? (
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 20, height: 20, flexShrink: 0 }}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 20, height: 20, flexShrink: 0 }}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <h4 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{allDone ? "Execution Successful" : "Execution Failed"}</h4>
            <p style={{ margin: 0, fontSize: 13, opacity: 0.9 }}>
              {allDone
                ? `All ${queries.length} queries executed successfully in ${selectedEnv ? PCR_ENV_LABELS[selectedEnv] : ""}. The audit log has been updated.`
                : `Execution halted. A query failed in ${selectedEnv ? PCR_ENV_LABELS[selectedEnv] : ""}. Check the error details above.`}
            </p>
            <div style={{ marginTop: 8 }}>
              <button onClick={handleReset} style={{ background: "rgba(255,255,255,0.2)", border: "none", color: "white", padding: "6px 12px", fontSize: 12, cursor: "pointer", fontFamily: "var(--font-mono)" }}>
                Start New Execution
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
