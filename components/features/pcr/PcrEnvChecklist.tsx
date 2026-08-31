"use client";

/**
 * PcrEnvChecklist — interactive environment status checklist.
 *
 * User can independently check/uncheck each environment.
 * NO forced sequential order — Test 1, Test 2, Test 3, Prod can be checked
 * while Pre-Prod remains unchecked.
 *
 * Used in:
 *   - Add PCR form (initial state)
 *   - PCR Detail page (update state)
 */

import { useState } from "react";
import type { PcrEnvironment, PcrEnvRecord } from "@/types/pcr.types";
import { PCR_ENV_ORDER, PCR_ENV_LABELS } from "@/types/pcr.types";
import { formatDateTime } from "@/lib/formatters";
export interface PcrEnvChecklistProps {
  environments: Record<PcrEnvironment, PcrEnvRecord>;
  onChange?: (env: PcrEnvironment, done: boolean) => void;
  readOnly?: boolean;
  mode?: "target" | "status";
}

export default function PcrEnvChecklist({
  environments,
  onChange,
  readOnly = false,
  mode = "status",
}: PcrEnvChecklistProps) {
  const envList = mode === "target" ? PCR_ENV_ORDER : PCR_ENV_ORDER.filter((e) => environments[e] !== undefined);
  const doneCount = envList.filter((e) => environments[e]?.done).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
      {/* Summary bar */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "8px 14px",
        background: "var(--cds-layer-02)",
        borderBottom: "1px solid var(--cds-border-subtle)",
      }}>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, color: "var(--cds-text-secondary)" }}>
          {mode === "target" ? "Target Environments" : "Environment Status"}
        </span>
        <span style={{
          fontFamily: "var(--font-mono)", fontSize: 11,
          color: doneCount === PCR_ENV_ORDER.length
            ? "var(--cds-support-success)"
            : doneCount > 0
            ? "var(--cds-interactive)"
            : "var(--cds-text-placeholder)",
        }}>
          {mode === "target" 
            ? `${doneCount} targeted` 
            : `${doneCount} / ${envList.length} done`}
        </span>
      </div>

      {/* Environment rows */}
      {envList.map((env, i) => {
        const record = environments[env];
        if (!record && mode === "status") return null; // safety check
        
        return (
          <EnvRow
            key={env}
            env={env}
            record={record || { done: false }} // fallback for target mode if undefined
            isLast={i === envList.length - 1}
            readOnly={readOnly}
            mode={mode}
            onToggle={(done) => onChange?.(env, done)}
          />
        );
      })}
    </div>
  );
}

function EnvRow({
  env,
  record,
  isLast,
  readOnly,
  mode,
  onToggle,
}: {
  env: PcrEnvironment;
  record: PcrEnvRecord;
  isLast: boolean;
  readOnly: boolean;
  mode: "target" | "status";
  onToggle: (done: boolean) => void;
}) {
  const [showNotes, setShowNotes] = useState(false);

  const isProd   = env === "PROD";
  const isDone   = record.done;

  // In target mode, we use interactive blue color. In status mode, green/red.
  const dotColor = isDone
    ? (mode === "target" ? "var(--cds-interactive)" : (isProd ? "var(--cds-support-error)" : "var(--cds-support-success)"))
    : "var(--cds-border-strong)";

  return (
    <div style={{
      borderBottom: isLast ? undefined : "1px solid var(--cds-border-subtle)",
    }}>
      <div
        style={{
          display: "flex", alignItems: "center", gap: 12,
          padding: "12px 14px",
          transition: "background var(--tr-fast)",
          cursor: readOnly ? "default" : "pointer",
        }}
        onClick={() => !readOnly && onToggle(!isDone)}
        onMouseEnter={(e) => {
          if (!readOnly) (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-hover)";
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLElement).style.background = "";
        }}
      >
        {/* Checkbox */}
        <div
          aria-hidden="true"
          style={{
            width: 16, height: 16, flexShrink: 0,
            border: `2px solid ${isDone ? dotColor : "var(--cds-border-strong)"}`,
            background: isDone ? dotColor : "transparent",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "all var(--tr-fast)",
          }}
        >
          {isDone && (
            <svg viewBox="0 0 12 10" fill="none" style={{ width: 9, height: 8 }}>
              <path d="M1 5l3.5 3.5L11 1" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>

        {/* Label */}
        <span style={{
          fontSize: 13,
          fontWeight: isDone ? 500 : 400,
          color: isDone ? "var(--cds-text-primary)" : "var(--cds-text-secondary)",
          flex: 1,
        }}>
          {PCR_ENV_LABELS[env]}
          {isProd && (
            <span style={{
              marginLeft: 8,
              fontFamily: "var(--font-mono)", fontSize: 9,
              padding: "1px 5px",
              background: "var(--cds-tag-red-bg)",
              color: "var(--cds-tag-red-text)",
            }}>
              PRODUCTION
            </span>
          )}
        </span>

        {/* Meta: who/when */}
        {isDone && record.executedBy && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 1 }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-interactive)" }}>
              @{record.executedBy}
            </span>
            {record.executedAt && (
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--cds-text-placeholder)" }}>
                {formatDateTime(record.executedAt)}
              </span>
            )}
          </div>
        )}

        {/* Notes toggle */}
        {isDone && record.notes && (
          <button
            onClick={(e) => { e.stopPropagation(); setShowNotes((v) => !v); }}
            style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              color: "var(--cds-text-placeholder)",
              background: "none", border: "none", cursor: "pointer",
              padding: "2px 6px",
              flexShrink: 0,
            }}
          >
            {showNotes ? "▲ notes" : "▼ notes"}
          </button>
        )}
      </div>

      {/* Notes row */}
      {isDone && record.notes && showNotes && (
        <div style={{
          margin: "0 14px 10px 42px",
          padding: "8px 12px",
          background: "var(--cds-layer-02)",
          borderLeft: "3px solid var(--cds-border-strong)",
          fontFamily: "var(--font-sans)", fontSize: 12,
          color: "var(--cds-text-secondary)",
          fontStyle: "italic",
        }}>
          {record.notes}
        </div>
      )}
    </div>
  );
}
