/**
 * PcrEnvTracker — compact horizontal environment status dots.
 * Reflects independent done/not-done per environment (no forced order).
 */

import type { PcrRecord, PcrEnvironment } from "@/types/pcr.types";
import { PCR_ENV_ORDER, PCR_ENV_LABELS } from "@/types/pcr.types";

export default function PcrEnvTracker({ pcr }: { pcr: PcrRecord }) {
  return (
    <div style={{ width: "100%", overflowX: "auto" }}>
      <div style={{
        display: "grid",
        gridTemplateColumns: `repeat(${PCR_ENV_ORDER.length}, 1fr)`,
        gap: 4,
        minWidth: 320,
        position: "relative",
      }}>
        {/* Connector line */}
        <div style={{
          position: "absolute",
          top: 11,
          left: "10%",
          right: "10%",
          height: 1,
          background: "var(--cds-border-subtle)",
          zIndex: 0,
        }} aria-hidden="true" />

        {PCR_ENV_ORDER.map((env) => {
          const done   = pcr.environments[env].done;
          const isProd = env === "PROD";

          const color = done
            ? isProd ? "var(--cds-support-error)" : "var(--cds-support-success)"
            : "var(--cds-border-strong)";

          const bg = done
            ? isProd ? "rgba(218,30,40,0.12)" : "rgba(25,128,56,0.12)"
            : "var(--cds-layer-01)";

          return (
            <div key={env} style={{
              display: "flex", flexDirection: "column", alignItems: "center",
              gap: 5, position: "relative", zIndex: 1,
            }}>
              {/* Circle */}
              <div style={{
                width: 22, height: 22,
                borderRadius: "50%",
                border: `2px solid ${color}`,
                background: bg,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                {done ? (
                  <svg viewBox="0 0 14 14" fill="none" style={{ width: 9, height: 9 }}>
                    <path d="M2 7l3.5 3.5L12 3" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  <div style={{ width: 5, height: 5, borderRadius: "50%", background: color, opacity: 0.4 }} />
                )}
              </div>

              {/* Label */}
              <span style={{
                fontFamily: "var(--font-mono)", fontSize: 9,
                fontWeight: done ? 600 : 400,
                color: done ? "var(--cds-text-secondary)" : "var(--cds-text-placeholder)",
                textAlign: "center", whiteSpace: "nowrap",
              }}>
                {PCR_ENV_LABELS[env]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
