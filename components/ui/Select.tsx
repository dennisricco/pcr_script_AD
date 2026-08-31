"use client";

/**
 * Custom Select — fully styled dropdown that matches the Carbon design system.
 * Replaces native <select> which cannot be styled consistently across browsers.
 */

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  width?: number | string;
}

export default function Select({
  options,
  value,
  onChange,
  placeholder = "Select…",
  ariaLabel,
  width = "auto",
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });

  useEffect(() => {
    if (open && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      setCoords({
        top: rect.bottom + window.scrollY,
        left: rect.left + window.scrollX,
        width: rect.width,
      });
    }
  }, [open]);

  const selected = options.find((o) => o.value === value);
  const displayLabel = selected ? selected.label : (options[0]?.label ?? placeholder);

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      // Ignore if clicking inside the portal list (has role="listbox")
      if ((e.target as Element).closest('[role="listbox"]')) return;
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Close on Escape
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  // Close on Scroll (since we use portal, scrolling would detach it)
  useEffect(() => {
    function handleScroll() {
      if (open) setOpen(false);
    }
    window.addEventListener("scroll", handleScroll, true); // true for capture phase to catch any scroll
    return () => window.removeEventListener("scroll", handleScroll, true);
  }, [open]);

  return (
    <div
      ref={ref}
      style={{ position: "relative", width, display: "inline-block", flexShrink: 0 }}
    >
      {/* Trigger */}
      <button
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((o) => !o)}
        style={{
          height: 32,
          padding: "0 10px 0 12px",
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          background: "var(--cds-layer-01)",
          border: "none",
          borderBottom: `1px solid ${open ? "var(--cds-interactive)" : "var(--cds-border-strong)"}`,
          color: "var(--cds-text-primary)",
          fontFamily: "var(--font-sans)",
          fontSize: 13,
          cursor: "pointer",
          whiteSpace: "nowrap",
          transition: "border-color var(--tr-fast)",
          outline: "none",
        }}
      >
        <span style={{ color: value ? "var(--cds-text-primary)" : "var(--cds-text-placeholder)" }}>
          {displayLabel}
        </span>
        {/* Chevron */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          style={{
            width: 14,
            height: 14,
            flexShrink: 0,
            color: "var(--cds-text-secondary)",
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform var(--tr-fast)",
          }}
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {/* Dropdown panel */}
      {open && typeof document !== "undefined" && createPortal(
        <ul
          role="listbox"
          aria-label={ariaLabel}
          style={{
            position: "absolute",
            top: coords.top,
            left: coords.left,
            width: coords.width,
            zIndex: 9999,
            background: "var(--cds-layer-01)",
            border: "1px solid var(--cds-border-strong)",
            borderTop: "2px solid var(--cds-interactive)",
            padding: 0,
            margin: 0,
            listStyle: "none",
            boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
            minWidth: 160,
            maxHeight: 280,
            overflowY: "auto",
          }}
        >
          {options.map((opt) => {
            const isActive = opt.value === value || (!value && opt === options[0]);
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isActive}
                onMouseDown={(e) => {
                  e.preventDefault();
                  onChange(opt.value);
                  setOpen(false);
                }}
                style={{
                  padding: "9px 16px",
                  fontSize: 13,
                  fontFamily: "var(--font-sans)",
                  color: isActive ? "var(--cds-interactive)" : "var(--cds-text-primary)",
                  background: isActive ? "var(--cds-layer-02)" : "transparent",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  transition: "background var(--tr-fast)",
                  borderLeft: `3px solid ${isActive ? "var(--cds-interactive)" : "transparent"}`,
                }}
                onMouseEnter={(e) => {
                  if (!isActive) (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-hover)";
                }}
                onMouseLeave={(e) => {
                  if (!isActive) (e.currentTarget as HTMLElement).style.background = "transparent";
                }}
              >
                {opt.label}
                {isActive && (
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" strokeWidth={2}
                    style={{ width: 13, height: 13, flexShrink: 0 }} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                  </svg>
                )}
              </li>
            );
          })}
        </ul>,
        document.body
      )}
    </div>
  );
}
