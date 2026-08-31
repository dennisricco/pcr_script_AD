/**
 * PcrQueryDetail — expandable SQL preview card for a single query.
 */

"use client";

import { useState } from "react";
import type { PcrQuery } from "@/types/pcr.types";

export default function PcrQueryDetail({ query }: { query: PcrQuery }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied]     = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(query.sqlContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div style={{
      border: "1px solid var(--cds-border-subtle)",
      background: "var(--cds-layer-01)",
      overflow: "hidden",
    }}>
      {/* Header */}
      <button
        onClick={() => setExpanded((v) => !v)}
        style={{
          width: "100%", display: "flex", alignItems: "center", gap: 12,
          padding: "10px 16px",
          background: "none", border: "none", cursor: "pointer",
          textAlign: "left",
          borderBottom: expanded ? "1px solid var(--cds-border-subtle)" : undefined,
          transition: "background var(--tr-fast)",
        }}
        aria-expanded={expanded}
      >
        {/* Order badge */}
        <span style={{
          fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700,
          padding: "2px 7px",
          background: "var(--cds-layer-02)",
          color: "var(--cds-text-secondary)",
          flexShrink: 0,
        }}>
          Q{query.order}
        </span>

        <span style={{ fontSize: 13, color: "var(--cds-text-primary)", flex: 1 }}>
          {query.description}
        </span>

        {/* Chevron */}
        <svg
          xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth={1.5}
          style={{
            width: 14, height: 14, color: "var(--cds-text-placeholder)", flexShrink: 0,
            transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform var(--tr-fast)",
          }}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {/* SQL Content */}
      {expanded && (
        <div>
          <div style={{
            background: "#1e1e2e",
            padding: "14px 20px",
            position: "relative",
          }}>
            <pre style={{
              fontFamily: "var(--font-mono)",
              fontSize: 12,
              lineHeight: 1.65,
              color: "#cdd6f4",
              margin: 0,
              whiteSpace: "pre",
              overflowX: "auto",
              tabSize: 2,
            }}>
              <code>{query.sqlContent}</code>
            </pre>
          </div>

          {/* Copy footer */}
          <div style={{
            padding: "6px 16px",
            borderTop: "1px solid var(--cds-border-subtle)",
            display: "flex", justifyContent: "flex-end",
          }}>
            <button
              onClick={handleCopy}
              style={{
                fontFamily: "var(--font-mono)", fontSize: 11,
                color: copied ? "var(--cds-support-success)" : "var(--cds-interactive)",
                background: "none", border: "none", cursor: "pointer", padding: 0,
              }}
            >
              {copied ? "✓ Copied" : "Copy SQL"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
