"use client";

/**
 * EnvSelector — pick which environment to execute a PCR on.
 * Shows all 5 environments with their current done/not-done status.
 */

import type { PcrRecord, PcrEnvironment } from "@/types/pcr.types";
import { PCR_ENV_ORDER, PCR_ENV_LABELS } from "@/types/pcr.types";

interface EnvSelectorProps {
  pcr?: PcrRecord;
  pcrs?: PcrRecord[];
  selected: PcrEnvironment | null;
  onSelect: (env: PcrEnvironment) => void;
}

export default function EnvSelector({ pcr, pcrs, selected, onSelect }: EnvSelectorProps) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6 }}>
      {PCR_ENV_ORDER.map((env) => {
        const envData  = pcr?.environments?.[env];
        const done     = envData?.done ?? false;
        const isActive = selected === env;
        const isCriticalEnv = env === "PRE_PROD" || env === "PROD";
        
        let isTargeted = true;
        if (pcr) {
          isTargeted = envData !== undefined;
        } else if (pcrs && pcrs.length > 0) {
          isTargeted = pcrs.some(p => p.environments?.[env] !== undefined);
        }

        const activeColor = isCriticalEnv ? "var(--cds-support-error)" : "var(--cds-interactive)";
        const activeBg = isCriticalEnv ? "rgba(218,30,40,0.08)" : "rgba(15,98,254,0.08)";

        return (
          <button
            key={env}
            type="button"
            onClick={() => onSelect(env)}
            disabled={!isTargeted}
            style={{
              padding: "10px 8px",
              display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
              border: `2px solid ${isActive ? activeColor : "var(--cds-border-subtle)"}`,
              background: isActive
                ? activeBg
                : done ? "var(--cds-layer-01)" : "var(--cds-layer-01)",
              cursor: isTargeted ? "pointer" : "not-allowed",
              opacity: isTargeted ? 1 : 0.5,
              transition: "all var(--tr-fast)",
            }}
          >
            {/* Status indicator */}
            <div style={{
              width: 20, height: 20,
              borderRadius: "50%",
              border: `2px solid ${
                done ? (isCriticalEnv ? "var(--cds-support-error)" : "var(--cds-support-success)")
                     : isActive ? activeColor : "var(--cds-border-strong)"
              }`,
              background: done ? (isCriticalEnv ? "rgba(218,30,40,0.15)" : "rgba(25,128,56,0.15)")
                               : isActive ? activeColor : "transparent",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "all var(--tr-fast)",
            }}>
              {done && (
                <svg viewBox="0 0 12 10" fill="none" style={{ width: 8, height: 7 }}>
                  <path d="M1 5l3.5 3.5L11 1"
                    stroke={isCriticalEnv ? "var(--cds-support-error)" : "var(--cds-support-success)"}
                    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>

            {/* Label */}
            <span style={{
              fontFamily: "var(--font-mono)", fontSize: 10,
              fontWeight: isActive ? 700 : 400,
              color: isActive
                ? activeColor
                : done ? "var(--cds-text-secondary)" : "var(--cds-text-placeholder)",
              textAlign: "center", whiteSpace: "nowrap",
            }}>
              {PCR_ENV_LABELS[env]}
            </span>

            {done && (
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: done ? (isCriticalEnv ? "var(--cds-support-error)" : "var(--cds-support-success)") : "var(--cds-text-placeholder)" }}>
                done
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
