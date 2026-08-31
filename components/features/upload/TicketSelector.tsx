"use client";

import { useState } from "react";
import type { JiraTicket } from "@/types/jira.types";
import { JiraStatusBadge } from "@/components/ui/Badge";
import { formatJiraKey } from "@/lib/formatters";

interface TicketSelectorProps {
  tickets: JiraTicket[];
  selected: string[];
  onChange: (keys: string[]) => void;
}

export default function TicketSelector({ tickets, selected, onChange }: TicketSelectorProps) {
  const [search, setSearch] = useState("");

  const filtered = tickets.filter(
    (t) => t.key.toLowerCase().includes(search.toLowerCase()) ||
           t.summary.toLowerCase().includes(search.toLowerCase())
  );

  function toggle(key: string) {
    onChange(selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key]);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {/* Toolbar */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <input
          type="search" placeholder="filter…" value={search}
          onChange={(e) => setSearch(e.target.value)} aria-label="Filter ticket list"
          style={{
            flex: 1, height: 28, padding: "0 10px",
            fontSize: 12, fontFamily: "var(--font-mono)",
            background: "var(--cds-layer-01)",
            border: "none", borderBottom: "1px solid var(--cds-border-strong)",
            color: "var(--cds-text-primary)", outline: "none",
          }}
        />
        <button type="button" onClick={() => onChange(filtered.map((t) => t.key))}
          style={{ fontSize: 11, color: "var(--cds-interactive)", background: "none", border: "none", cursor: "pointer", fontFamily: "var(--font-mono)" }}>
          all
        </button>
        <button type="button" onClick={() => onChange([])}
          style={{ fontSize: 11, color: "var(--cds-text-placeholder)", background: "none", border: "none", cursor: "pointer", fontFamily: "var(--font-mono)" }}>
          none
        </button>
      </div>

      {/* List */}
      <div role="listbox" aria-label="Select tickets" aria-multiselectable="true"
        style={{ maxHeight: 280, overflowY: "auto", border: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-01)" }}>
        {filtered.length === 0 ? (
          <p style={{ padding: "24px 16px", textAlign: "center", fontSize: 12, fontFamily: "var(--font-mono)", color: "var(--cds-text-placeholder)" }}>
            no matches
          </p>
        ) : filtered.map((ticket, i) => {
          const isSelected = selected.includes(ticket.key);
          return (
            <div key={ticket.id} role="option" aria-selected={isSelected} onClick={() => toggle(ticket.key)}
              style={{
                display: "flex", alignItems: "flex-start", gap: 10,
                padding: "9px 14px", cursor: "pointer",
                borderTop: i > 0 ? "1px solid var(--cds-border-subtle)" : undefined,
                background: isSelected ? "var(--cds-tag-blue-bg)" : "transparent",
                transition: "background var(--tr-fast)",
              }}
              onMouseEnter={(e) => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-hover)"; }}
              onMouseLeave={(e) => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
            >
              {/* Checkbox */}
              <div aria-hidden="true" style={{
                width: 14, height: 14, flexShrink: 0, marginTop: 2,
                border: `1px solid ${isSelected ? "var(--cds-interactive)" : "var(--cds-border-strong)"}`,
                background: isSelected ? "var(--cds-interactive)" : "transparent",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all var(--tr-fast)",
              }}>
                {isSelected && (
                  <svg viewBox="0 0 10 8" fill="none" style={{ width: 8, height: 8 }}>
                    <path d="M1 4l3 3 5-6" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, color: "var(--cds-interactive)" }}>
                    {formatJiraKey(ticket.key)}
                  </span>
                  <JiraStatusBadge status={ticket.status} />
                </div>
                <p style={{ fontSize: 12, color: "var(--cds-text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", margin: 0 }}>
                  {ticket.summary}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {selected.length > 0 && (
        <p style={{ fontSize: 11, color: "var(--cds-text-placeholder)", fontFamily: "var(--font-mono)" }}>
          {selected.length} ticket{selected.length !== 1 ? "s" : ""} selected
        </p>
      )}
    </div>
  );
}
