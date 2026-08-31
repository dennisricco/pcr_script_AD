"use client";

import { useState, useRef, useEffect } from "react";
import type { PcrRecord } from "@/types/pcr.types";
import { PCR_ENV_ORDER, PCR_ENV_LABELS } from "@/types/pcr.types";
import { PcrStatusBadge } from "@/components/features/pcr/PcrStatusBadge";

interface PcrSelectorProps {
  pcrs: PcrRecord[];
  selected: PcrRecord[];
  onToggle: (pcr: PcrRecord) => void;
  onClear: () => void;
  onOpenChange?: (open: boolean) => void;
}

export default function PcrSelector({ pcrs, selected, onToggle, onClear, onOpenChange }: PcrSelectorProps) {
  const [open,        setOpen]        = useState(false);
  const [search,      setSearch]      = useState("");
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 0 });
  const triggerRef = useRef<HTMLDivElement>(null);

  const filtered = pcrs.filter(
    (p) =>
      !search ||
      p.pcrNumber.toLowerCase().includes(search.toLowerCase()) ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      (p.jiraTicketKey ?? "").toLowerCase().includes(search.toLowerCase())
  );

  function handleToggleOpen() {
    if (!open) {
      if (triggerRef.current) {
        const rect = triggerRef.current.getBoundingClientRect();
        setDropdownPos({ top: rect.bottom + 1, left: rect.left, width: rect.width });
      }
      setOpen(true);
    } else {
      setOpen(false);
    }
  }

  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      const target = e.target as Node;
      const dropdown = document.getElementById("pcr-sel-dropdown");
      if (triggerRef.current && !triggerRef.current.contains(target) && dropdown && !dropdown.contains(target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  return (
    <div ref={triggerRef}>
      {/* Trigger button */}
      <div
        onClick={handleToggleOpen}
        style={{
          minHeight: 36, padding: "4px 12px",
          display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8,
          background: "var(--cds-layer-01)", cursor: "pointer",
          border: "none",
          borderBottom: `1px solid ${open ? "var(--cds-interactive)" : "var(--cds-border-strong)"}`,
          transition: "border-color var(--tr-fast)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", flex: 1 }}>
          {selected.length === 0 && (
            <span style={{ fontSize: 13, color: "var(--cds-text-placeholder)", lineHeight: "28px" }}>Select PCRs from database…</span>
          )}
          {selected.map((p) => (
            <span key={p.id} style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              background: "var(--cds-layer-02)", padding: "2px 8px", borderRadius: 14,
              border: "1px solid var(--cds-border-subtle)",
              fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-primary)",
            }}>
              {p.pcrNumber}
              <button 
                onClick={(e) => { e.stopPropagation(); onToggle(p); }}
                style={{ background: "none", border: "none", padding: 0, margin: 0, cursor: "pointer", color: "var(--cds-text-placeholder)", display: "flex", alignItems: "center" }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 10, height: 10 }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </span>
          ))}
        </div>
        
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {selected.length > 0 && (
            <button
              onClick={(e) => { e.stopPropagation(); onClear(); }}
              style={{ background: "none", border: "none", fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-support-error)", cursor: "pointer", textDecoration: "underline" }}
            >
              Clear
            </button>
          )}
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}
            style={{ width: 14, height: 14, color: "var(--cds-text-secondary)", transform: open ? "rotate(180deg)" : "none", transition: "transform var(--tr-fast)" }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
          </svg>
        </div>
      </div>

      {/* Dropdown — position: fixed so it escapes any overflow:hidden parent */}
      {open && (
        <div
          id="pcr-sel-dropdown"
          style={{
            position: "fixed",
            top: dropdownPos.top,
            left: dropdownPos.left,
            width: dropdownPos.width,
            zIndex: 9999,
            background: "var(--cds-layer-01)",
            border: "1px solid var(--cds-border-strong)",
            borderTop: "2px solid var(--cds-interactive)",
            boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
            maxHeight: 360, overflow: "hidden",
            display: "flex", flexDirection: "column",
          }}
        >
          {/* Search */}
          <div style={{ padding: "8px 12px", borderBottom: "1px solid var(--cds-border-subtle)" }}>
            <input
              autoFocus
              type="search"
              placeholder="Filter by PCR number, title, JIRA…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: "100%", height: 28, padding: "0 8px", fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--cds-text-primary)", background: "var(--cds-layer-02)", border: "none", outline: "none" }}
            />
          </div>

          {/* Results */}
          <ul style={{ overflowY: "auto", padding: 0, margin: 0, listStyle: "none", flex: 1 }}>
            {filtered.length === 0 && (
              <li style={{ padding: "16px 14px", fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)" }}>
                No matching PCRs found.
              </li>
            )}
            {filtered.map((pcr) => {
              const isSelected = selected.some((s) => s.id === pcr.id);
              return (
                <li key={pcr.id}
                  onClick={() => onToggle(pcr)}
                  style={{ 
                    padding: "10px 14px", cursor: "pointer", borderBottom: "1px solid var(--cds-border-subtle)", transition: "background var(--tr-fast)",
                    background: isSelected ? "rgba(15,98,254,0.05)" : "transparent"
                  }}
                  onMouseEnter={(e) => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-hover)"; }}
                  onMouseLeave={(e) => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = "transparent"; }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <div style={{ 
                      marginTop: 2,
                      width: 14, height: 14, border: `1px solid ${isSelected ? "var(--cds-interactive)" : "var(--cds-border-strong)"}`, 
                      background: isSelected ? "var(--cds-interactive)" : "transparent",
                      display: "flex", alignItems: "center", justifyContent: "center"
                    }}>
                      {isSelected && (
                        <svg viewBox="0 0 12 10" fill="none" style={{ width: 8, height: 7 }}>
                          <path d="M1 5l3.5 3.5L11 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </div>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                        <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: "var(--cds-interactive)" }}>{pcr.pcrNumber}</span>
                        {pcr.jiraTicketKey && <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>{pcr.jiraTicketKey}</span>}
                        <PcrStatusBadge status={pcr.status} />
                      </div>
                      <p style={{ fontSize: 12, color: "var(--cds-text-primary)", margin: 0, lineHeight: 1.3 }}>{pcr.title}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
