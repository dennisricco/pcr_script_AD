"use client";

/**
 * PcrQueryEnvTable — detailed environment status matrix for all queries in a PCR.
 *
 * Renders a table where rows = queries and columns = environments.
 * Each cell shows the status of that query in that environment.
 * Approver/Admin can trigger execution per environment via the action row.
 */

import { useState } from "react";
import type { PcrRecord, PcrEnvironment } from "@/types/pcr.types";
import { PCR_ENV_ORDER, PCR_ENV_LABELS } from "@/types/pcr.types";
import Button from "@/components/ui/Button";

type PcrQueryEnvStatus = "pending" | "running" | "passed" | "failed" | "skipped";

const statusColor: Record<PcrQueryEnvStatus, string> = {
  pending: "var(--cds-text-placeholder)",
  running: "var(--cds-interactive)",
  passed:  "var(--cds-support-success)",
  failed:  "var(--cds-support-error)",
  skipped: "var(--cds-support-warning)",
};

const statusBg: Record<PcrQueryEnvStatus, string> = {
  pending: "transparent",
  running: "rgba(15,98,254,0.1)",
  passed:  "rgba(25,128,56,0.1)",
  failed:  "rgba(218,30,40,0.1)",
  skipped: "rgba(178,134,0,0.1)",
};

const statusLabel: Record<PcrQueryEnvStatus, string> = {
  pending: "Pending",
  running: "Running",
  passed:  "Passed",
  failed:  "Failed",
  skipped: "Skipped",
};

function StatusCell({ status }: { status: PcrQueryEnvStatus }) {
  return (
    <div style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 5,
      padding: "3px 8px",
      background: statusBg[status],
      fontFamily: "var(--font-mono)",
      fontSize: 10,
      fontWeight: 500,
      letterSpacing: "0.04em",
      color: statusColor[status],
      whiteSpace: "nowrap",
    }}>
      <span style={{
        width: 6, height: 6,
        borderRadius: "50%",
        background: statusColor[status],
        flexShrink: 0,
        boxShadow: status === "running" ? `0 0 5px ${statusColor[status]}` : undefined,
      }} />
      {statusLabel[status]}
    </div>
  );
}

interface PcrQueryEnvTableProps {
  pcr: PcrRecord;
  userRole?: "OPERATOR" | "APPROVER" | "ADMIN";
}

export default function PcrQueryEnvTable({
  pcr,
  userRole = "APPROVER",
}: PcrQueryEnvTableProps) {
  const [triggering, setTriggering] = useState<PcrEnvironment | null>(null);
  const [triggered,  setTriggered]  = useState<Set<PcrEnvironment>>(new Set());

  // Determine which environments are actionable (all queries in prev env passed)
  function canTriggerEnv(env: PcrEnvironment): boolean {
    if (userRole === "OPERATOR") return false;
    const envIdx = PCR_ENV_ORDER.indexOf(env);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (envIdx === 0) {
      return pcr.queries.every((q) => (q as any).envStatus?.[env] === "pending" || (q as any).envStatus?.[env] === "failed");
    }
    const prevEnv = PCR_ENV_ORDER[envIdx - 1];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return pcr.queries.every((q) => (q as any).envStatus?.[prevEnv] === "passed");
  }

  async function handleTrigger(env: PcrEnvironment) {
    setTriggering(env);
    await new Promise((r) => setTimeout(r, 1200));
    setTriggered((prev) => new Set([...prev, env]));
    setTriggering(null);
  }

  const canTrigger = userRole === "APPROVER" || userRole === "ADMIN";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
      {/* Table */}
      <div style={{ overflowX: "auto", border: "1px solid var(--cds-border-subtle)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 700 }}>
          <thead>
            <tr style={{ background: "var(--cds-layer-02)", borderBottom: "1px solid var(--cds-border-strong)" }}>
              {/* Query column */}
              <th style={{
                padding: "10px 16px", textAlign: "left", width: 260,
                fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600,
                letterSpacing: "0.07em", textTransform: "uppercase",
                color: "var(--cds-text-secondary)",
                borderRight: "1px solid var(--cds-border-subtle)",
              }}>
                Query
              </th>
              {PCR_ENV_ORDER.map((env) => (
                <th key={env} style={{
                  padding: "10px 16px", textAlign: "center",
                  fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600,
                  letterSpacing: "0.07em", textTransform: "uppercase",
                  color: "var(--cds-text-secondary)",
                  borderRight: "1px solid var(--cds-border-subtle)",
                  minWidth: 110,
                }}>
                  {PCR_ENV_LABELS[env]}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {pcr.queries.map((query, i) => (
              <tr
                key={query.id}
                style={{
                  borderTop: i > 0 ? "1px solid var(--cds-border-subtle)" : undefined,
                  transition: "background var(--tr-fast)",
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-01)"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = ""; }}
              >
                {/* Query info */}
                <td style={{
                  padding: "12px 16px",
                  borderRight: "1px solid var(--cds-border-subtle)",
                  verticalAlign: "top",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span style={{
                      fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700,
                      background: "var(--cds-layer-02)",
                      color: "var(--cds-text-secondary)",
                      padding: "1px 6px",
                    }}>
                      Q{query.order}
                    </span>
                  </div>
                  <p style={{ fontSize: 12, color: "var(--cds-text-primary)", margin: 0, lineHeight: 1.4 }}>
                    {query.description}
                  </p>
                </td>

                {/* Status per environment */}
                {PCR_ENV_ORDER.map((env) => (
                  <td key={env} style={{
                    padding: "12px 16px",
                    textAlign: "center",
                    verticalAlign: "middle",
                    borderRight: "1px solid var(--cds-border-subtle)",
                  }}>
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    <StatusCell status={(query as any).envStatus?.[env] ?? "pending"} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>

          {/* Action row — trigger buttons */}
          {canTrigger && (
            <tfoot>
              <tr style={{ borderTop: "2px solid var(--cds-border-strong)", background: "var(--cds-layer-02)" }}>
                <td style={{
                  padding: "10px 16px",
                  fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600,
                  letterSpacing: "0.07em", textTransform: "uppercase",
                  color: "var(--cds-text-placeholder)",
                  borderRight: "1px solid var(--cds-border-subtle)",
                }}>
                  Trigger
                </td>
                {PCR_ENV_ORDER.map((env) => {
                  const isTriggerable = canTriggerEnv(env) && !triggered.has(env);
                  const isRunning     = triggering === env;
                  const isDone        = triggered.has(env);

                  return (
                    <td key={env} style={{
                      padding: "8px 12px",
                      textAlign: "center",
                      borderRight: "1px solid var(--cds-border-subtle)",
                    }}>
                      {isDone ? (
                        <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-support-success)" }}>
                          ✓ triggered
                        </span>
                      ) : (
                        <Button
                          variant={isTriggerable ? "primary" : "ghost"}
                          size="sm"
                          loading={isRunning}
                          disabled={!isTriggerable || triggering !== null}
                          onClick={() => handleTrigger(env)}
                          style={{ fontSize: 11, height: 26, padding: "0 10px" }}
                        >
                          {isTriggerable ? "Run" : "—"}
                        </Button>
                      )}
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Legend */}
      <div style={{
        padding: "10px 16px",
        background: "var(--cds-layer-01)",
        borderTop: "1px solid var(--cds-border-subtle)",
        display: "flex", gap: 16, flexWrap: "wrap",
      }}>
        {(Object.entries(statusLabel) as [PcrQueryEnvStatus, string][]).map(([status, label]) => (
          <div key={status} style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: statusColor[status], flexShrink: 0 }} />
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
              {label}
            </span>
          </div>
        ))}
        {canTrigger && (
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)", marginLeft: "auto" }}>
            Trigger buttons unlock when previous environment is fully passed.
          </span>
        )}
      </div>
    </div>
  );
}
