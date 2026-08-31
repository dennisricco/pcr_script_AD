"use client";

/**
 * ReleaseCard — shows one release group with its PCRs and bulk-run button.
 *
 * BE handles:
 *   - POST /api/releases/:id/bulk-run → queues all PCRs for sequential execution
 *   - GET  /api/releases/:id/progress → polling endpoint for bulk run status
 *
 * FE handles:
 *   - Render grouped PCRs per release
 *   - Trigger bulk run with single click
 *   - Poll and display real-time progress
 */

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PcrReleaseGroup, PcrEnvironment, BulkRunProgress } from "@/types/pcr.types";
import { PCR_ENV_LABELS, PCR_ENV_ORDER } from "@/types/pcr.types";
import { PcrStatusBadge } from "@/components/features/pcr/PcrStatusBadge";
import EnvSelector from "@/components/features/pipeline/EnvSelector";
import Button from "@/components/ui/Button";
import { apiPost, apiGet } from "@/lib/api-client";
import { formatDate } from "@/lib/formatters";

interface TaskDetail {
  task_id: string;
  pcr_number: string;
  pcr_title: string;
  status: string; // PENDING, RUNNING, SUCCESS, FAILED, PARTIAL_FAILED
  error_message: string | null;
}

interface SquadStatus {
  squad_id: string;
  squad_name: string;
  total_pcrs: number;
  completed_pcrs: number;
  failed_pcrs: number;
  tasks: TaskDetail[];
}

interface BulkRunStatusData {
  bulkRun: {
    id: string;
    status: string; // PENDING, RUNNING, COMPLETED, PARTIAL_FAILED, FAILED
    started_at: string;
    completed_at: string | null;
  } | null;
  squadStatuses: SquadStatus[];
}

interface ReleaseCardProps {
  group: PcrReleaseGroup;
}

export default function ReleaseCard({ group }: ReleaseCardProps) {
  const router = useRouter();
  const { release, pcrs } = group;

  const [expanded,    setExpanded]    = useState(false);
  const [selectedEnv, setSelectedEnv] = useState<PcrEnvironment | null>(null);
  const [showEnvPicker, setShowEnvPicker] = useState(false);
  const [bulkRunning, setBulkRunning]  = useState(false);
  
  const [liveStatus, setLiveStatus] = useState<BulkRunStatusData | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [expandedSquadErrors, setExpandedSquadErrors] = useState<Set<string>>(new Set());
  const [lastEnv, setLastEnv] = useState<PcrEnvironment | null>(null);

  const [selectedPcrs, setSelectedPcrs] = useState<string[]>(pcrs.map(p => p.id));

  const completedPct = Math.round((release.doneCount / release.pcrCount) * 100);
  const isCompleted  = release.doneCount === release.pcrCount;

  // Setup Polling
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPolling) {
      interval = setInterval(async () => {
        try {
          const data = await apiGet<BulkRunStatusData>(`/runbook/execute-bulk/${release.id}/status`);
          if (data && data.bulkRun) {
            setLiveStatus(data);
            const status = data.bulkRun.status;
            if (status === 'COMPLETED' || status === 'PARTIAL_FAILED' || status === 'FAILED') {
              setIsPolling(false);
              setBulkRunning(false);
            }
          }
        } catch (error) {
          console.error("Failed to fetch bulk run status", error);
        }
      }, 3000); // poll every 3 seconds
    }
    return () => clearInterval(interval);
  }, [isPolling, release.id]);

  // Group PCRs by Squad
  const groupedBySquad = pcrs.reduce((acc, pcr) => {
    const squad = pcr.squadName || "Unassigned";
    if (!acc[squad]) acc[squad] = [];
    acc[squad].push(pcr);
    return acc;
  }, {} as Record<string, typeof pcrs>);

  async function handleBulkRun() {
    if (!selectedEnv) return;
    setBulkRunning(true);
    setShowEnvPicker(false);
    setLastEnv(selectedEnv);

    try {
      await apiPost<any>(`/runbook/execute-bulk/${release.id}`, {
        environment: selectedEnv,
      });

      // Start polling
      setIsPolling(true);
      // Optimistic initial state
      setLiveStatus({
        bulkRun: {
          id: "", status: "RUNNING", started_at: new Date().toISOString(), completed_at: null
        },
        squadStatuses: []
      });

    } catch (err) {
      alert(`Failed to start bulk run: ${err instanceof Error ? err.message : String(err)}`);
      setBulkRunning(false);
    }
  }

  async function handleRetryFailed() {
    if (!lastEnv && !selectedEnv) {
      alert('Pilih environment terlebih dahulu sebelum Retry.');
      return;
    }
    const env = lastEnv || selectedEnv;
    setIsRetrying(true);
    try {
      await apiPost<any>(`/runbook/execute-bulk/${release.id}/retry`, { environment: env });
      setIsPolling(true);
      setLiveStatus(prev => prev ? {
        ...prev,
        bulkRun: prev.bulkRun ? { ...prev.bulkRun, status: 'RUNNING' } : null,
      } : null);
    } catch (err) {
      alert(`Retry failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsRetrying(false);
    }
  }

  function toggleSquadErrorExpand(squadId: string) {
    setExpandedSquadErrors(prev => {
      const next = new Set(prev);
      if (next.has(squadId)) next.delete(squadId);
      else next.add(squadId);
      return next;
    });
  }

  function togglePcrSelection(id: string) {
    setSelectedPcrs(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  function toggleSquadSelection(squadPcrs: typeof pcrs, selectAll: boolean) {
    const ids = squadPcrs.map(p => p.id);
    if (selectAll) {
      setSelectedPcrs(prev => Array.from(new Set([...prev, ...ids])));
    } else {
      setSelectedPcrs(prev => prev.filter(x => !ids.includes(x)));
    }
  }

  const pcrWithBlob = pcrs.filter((p) =>
    p.queries.some((q) => q.queryType === "blob_file")
  );

  return (
    <div style={{
      border: "1px solid var(--cds-border-subtle)",
      background: "var(--cds-layer-01)",
      overflow: "hidden",
    }}>
      {/* Release header */}
      <div style={{
        padding: "14px 18px",
        background: "var(--cds-layer-02)",
        borderBottom: "1px solid var(--cds-border-subtle)",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            padding: "3px 10px",
            background: isCompleted ? "var(--cds-tag-green-bg)" : "var(--cds-tag-blue-bg)",
            color: isCompleted ? "var(--cds-tag-green-text)" : "var(--cds-tag-blue-text)",
            fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 700,
          }}>
            {release.releaseTag}
          </div>
          <span style={{ fontSize: 13, fontWeight: 500, color: "var(--cds-text-primary)" }}>
            {release.description}
          </span>
          {pcrWithBlob.length > 0 && (
            <span style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              padding: "1px 7px",
              background: "var(--cds-tag-yellow-bg)", color: "var(--cds-tag-yellow-text)",
            }}>
              {pcrWithBlob.length} with file
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Progress */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
              {release.doneCount}/{release.pcrCount} done
            </span>
            <div style={{ width: 80, height: 3, background: "var(--cds-layer-01)", overflow: "hidden" }}>
              <div style={{
                height: "100%", width: `${completedPct}%`,
                background: isCompleted ? "var(--cds-support-success)" : "var(--cds-interactive)",
                transition: "width 300ms ease",
              }} />
            </div>
          </div>

          {/* Bulk run button */}
          {!isCompleted && (
            <Button
              variant="primary" size="sm"
              onClick={() => setShowEnvPicker((v) => !v)}
              leftIcon={
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 13, height: 13 }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8.689c0-.864.933-1.406 1.683-.977l7.108 4.061a1.125 1.125 0 0 1 0 1.954l-7.108 4.061A1.125 1.125 0 0 1 3 16.811V8.69ZM12.75 8.689c0-.864.933-1.406 1.683-.977l7.108 4.061a1.125 1.125 0 0 1 0 1.954l-7.108 4.061a1.125 1.125 0 0 1-1.683-.977V8.69Z" />
                </svg>
              }
            >
              Run Release
            </Button>
          )}

          {/* Expand/collapse */}
          <button
            onClick={() => setExpanded((v) => !v)}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--cds-text-secondary)", fontFamily: "var(--font-mono)", fontSize: 11 }}
          >
            {expanded ? "▲ hide" : `▼ ${pcrs.length} PCRs`}
          </button>
        </div>
      </div>

      {/* Environment picker for bulk run */}
      {showEnvPicker && !isPolling && !liveStatus && (
        <div style={{
          padding: "14px 18px",
          borderBottom: "1px solid var(--cds-border-subtle)",
          background: "var(--cds-tag-blue-bg)",
          display: "flex", flexDirection: "column", gap: 10,
        }}>
          <p style={{ fontSize: 12, color: "var(--cds-tag-blue-text)", margin: 0 }}>
            Select environment to run <strong>all PCRs in {release.releaseTag}</strong> concurrently per squad using background workers:
          </p>
            <EnvSelector
              selected={selectedEnv}
              onSelect={setSelectedEnv}
            />
          {selectedEnv && (
            <div style={{ display: "flex", gap: 8 }}>
              <Button
                variant="primary" size="sm"
                onClick={handleBulkRun}
                loading={bulkRunning}
              >
                Start Bulk Run on {PCR_ENV_LABELS[selectedEnv]}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => { setShowEnvPicker(false); setSelectedEnv(null); }}>
                Cancel
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Live Bulk Run Dashboard */}
      {liveStatus && liveStatus.bulkRun && (
        <div style={{
          padding: "16px 20px",
          borderBottom: "1px solid var(--cds-border-subtle)",
          background: liveStatus.bulkRun.status === "COMPLETED"
            ? "rgba(25,128,56,0.06)"
            : liveStatus.bulkRun.status === "PARTIAL_FAILED" || liveStatus.bulkRun.status === "FAILED"
            ? "var(--cds-tag-red-bg)"
            : "rgba(15,98,254,0.04)",
          display: "flex", flexDirection: "column", gap: 12,
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {(liveStatus.bulkRun.status === "RUNNING" || liveStatus.bulkRun.status === "PENDING") && (
                <svg className="animate-spin" style={{ width: 14, height: 14, color: "var(--cds-interactive)" }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              )}
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 700,
                color: liveStatus.bulkRun.status === "COMPLETED" ? "var(--cds-support-success)"
                  : liveStatus.bulkRun.status === "PARTIAL_FAILED" ? "var(--cds-support-error)"
                  : "var(--cds-interactive)",
              }}>
                {liveStatus.bulkRun.status === "COMPLETED"
                  ? `✓ Bulk Run Selesai (${release.releaseTag})`
                  : liveStatus.bulkRun.status === "PARTIAL_FAILED"
                  ? `⚠ Bulk Run Selesai dengan Error (${release.releaseTag})`
                  : `Sedang Berjalan di Background (${release.releaseTag})`
                }
              </span>
            </div>
            
            {!isPolling && (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {/* Retry Failed button — only if there are failures */}
                {(liveStatus.bulkRun.status === 'PARTIAL_FAILED' || liveStatus.bulkRun.status === 'FAILED') && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={handleRetryFailed}
                    loading={isRetrying}
                    leftIcon={
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 13, height: 13 }}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
                      </svg>
                    }
                  >
                    Retry Failed
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={() => { setLiveStatus(null); }}>
                  Tutup Monitor
                </Button>
                <Button variant="primary" size="sm" onClick={() => router.push("/execution-log")}>
                  Lihat Detail Error (Log)
                </Button>
              </div>
            )}
          </div>
          
          {/* Squad Breakdown */}
          <div style={{ 
            display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 8,
            marginTop: 4
          }}>
          {liveStatus.squadStatuses.map(squad => {
              const total = squad.total_pcrs;
              const done = squad.completed_pcrs;
              const failed = squad.failed_pcrs;
              const progressPct = total > 0 ? ((done + failed) / total) * 100 : 0;
              const isSquadDone = (done + failed) === total;
              const failedTasks = squad.tasks.filter(t => t.status === 'FAILED' || t.status === 'PARTIAL_FAILED');
              const isErrorExpanded = expandedSquadErrors.has(squad.squad_id);

              return (
                <div key={squad.squad_name} style={{
                  background: "var(--cds-layer-01)",
                  border: `1px solid ${failed > 0 ? "var(--cds-support-error)" : "var(--cds-border-subtle)"}`,
                  borderRadius: 4,
                  overflow: "hidden",
                }}>
                  {/* Squad Summary */}
                  <div style={{ padding: "8px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700, color: "var(--cds-text-secondary)" }}>
                        {squad.squad_name}
                      </span>
                      <span style={{ fontSize: 10, color: "var(--cds-text-placeholder)" }}>
                        {done + failed} / {total}
                      </span>
                    </div>

                    {/* Squad Mini Progress Bar */}
                    <div style={{ height: 4, background: "var(--cds-layer-02)", borderRadius: 2, overflow: "hidden" }}>
                      <div style={{
                        height: "100%",
                        width: `${progressPct}%`,
                        background: failed > 0 ? "var(--cds-support-error)" : isSquadDone ? "var(--cds-support-success)" : "var(--cds-interactive)",
                        transition: "width 400ms ease"
                      }} />
                    </div>

                    {/* Counters */}
                    <div style={{ display: "flex", gap: 10, fontSize: 10, alignItems: "center" }}>
                      <span style={{ color: "var(--cds-support-success)" }}>✅ {done}</span>
                      {failed > 0 && (
                        <button
                          onClick={() => toggleSquadErrorExpand(squad.squad_id)}
                          style={{
                            background: "none", border: "none", cursor: "pointer",
                            color: "var(--cds-support-error)", fontSize: 10, padding: 0,
                            display: "flex", alignItems: "center", gap: 3,
                          }}
                        >
                          ❌ {failed} gagal {isErrorExpanded ? "▲" : "▼"}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Collapsible: Failed task list */}
                  {failed > 0 && isErrorExpanded && (
                    <div style={{
                      borderTop: "1px solid var(--cds-support-error)",
                      background: "rgba(250,77,86,0.05)",
                      maxHeight: 200, overflowY: "auto",
                    }}>
                      {failedTasks.map(task => (
                        <div key={task.task_id} style={{
                          padding: "6px 12px",
                          borderBottom: "1px solid rgba(250,77,86,0.1)",
                          display: "flex", flexDirection: "column", gap: 2,
                        }}>
                          <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700, color: "var(--cds-support-error)" }}>
                            {task.pcr_number} — {task.pcr_title}
                          </span>
                          {task.error_message && (
                            <span style={{
                              fontFamily: "var(--font-mono)", fontSize: 9,
                              color: "var(--cds-text-secondary)",
                              wordBreak: "break-all", whiteSpace: "pre-wrap",
                            }}>
                              {task.error_message}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            
            {liveStatus.squadStatuses.length === 0 && (
              <span style={{ fontSize: 12, color: "var(--cds-text-placeholder)", fontStyle: "italic" }}>
                Menyiapkan squad di Redis...
              </span>
            )}
          </div>
        </div>
      )}

      {/* PCR list Grouped by Squad */}
      {expanded && (
        <div style={{ display: "flex", flexDirection: "column", gap: 0, background: "var(--cds-layer-01)" }}>
          {Object.entries(groupedBySquad).map(([squad, squadPcrs]) => {
            const allSelected = squadPcrs.every(p => selectedPcrs.includes(p.id));
            const someSelected = squadPcrs.some(p => selectedPcrs.includes(p.id));
            
            return (
              <div key={squad} style={{ borderTop: "1px solid var(--cds-border-subtle)" }}>
                {/* Squad Header */}
                <div style={{
                  padding: "8px 18px",
                  background: "var(--cds-layer-02)",
                  display: "flex", alignItems: "center", gap: 12,
                }}>
                  <input 
                    type="checkbox" 
                    checked={allSelected} 
                    ref={input => { if (input) input.indeterminate = someSelected && !allSelected; }}
                    onChange={(e) => toggleSquadSelection(squadPcrs, e.target.checked)}
                    style={{ cursor: "pointer" }}
                  />
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: "var(--cds-text-secondary)" }}>
                    SQUAD: {squad.toUpperCase()} ({squadPcrs.length} PCRs)
                  </span>
                </div>
                
                {/* Squad PCRs */}
                {squadPcrs.map((pcr) => (
                  <div
                    key={pcr.id}
                    style={{
                      display: "flex", alignItems: "center", gap: 12,
                      padding: "10px 18px", paddingLeft: 42,
                      borderTop: "1px solid var(--cds-border-subtle)",
                      transition: "background var(--tr-fast)",
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-hover)"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = ""; }}
                  >
                    <input 
                      type="checkbox" 
                      checked={selectedPcrs.includes(pcr.id)}
                      onChange={() => togglePcrSelection(pcr.id)}
                      style={{ cursor: "pointer" }}
                    />
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: "var(--cds-interactive)", flexShrink: 0 }}>
                      {pcr.pcrNumber}
                    </span>
                    <span style={{ fontSize: 12, color: "var(--cds-text-primary)", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {pcr.title}
                    </span>

                    {/* Blob indicator */}
                    {pcr.queries.some((q) => q.queryType === "blob_file") && (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
                        style={{ width: 13, height: 13, color: "var(--cds-support-warning)", flexShrink: 0 }}
                        aria-label="Contains file attachment">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m18.375 12.739-7.693 7.693a4.5 4.5 0 0 1-6.364-6.364l10.94-10.94A3 3 0 1 1 19.5 7.372L8.552 18.32m.009-.01-.01.01m5.699-9.941-7.81 7.81a1.5 1.5 0 0 0 2.112 2.13" />
                      </svg>
                    )}

                    <PcrStatusBadge status={pcr.status} />
                    <Link href={`/pcr/${pcr.id}`} style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-interactive)", textDecoration: "none", flexShrink: 0 }}>
                      View →
                    </Link>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
