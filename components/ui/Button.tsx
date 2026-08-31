"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
type ButtonSize    = "sm" | "md";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  children: ReactNode;
}

const base: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", justifyContent: "center",
  fontFamily: "var(--font-sans)", fontWeight: 400,
  border: "none", cursor: "pointer",
  transition: "background var(--tr-fast), color var(--tr-fast)",
  whiteSpace: "nowrap", userSelect: "none",
};

const variants: Record<ButtonVariant, React.CSSProperties> = {
  primary:   { background: "var(--cds-interactive)",      color: "var(--cds-text-on-color)" },
  secondary: { background: "var(--cds-layer-02)",         color: "var(--cds-text-primary)",   border: "1px solid var(--cds-border-strong)" },
  danger:    { background: "var(--cds-support-error)",    color: "var(--cds-text-on-color)" },
  ghost:     { background: "transparent",                 color: "var(--cds-text-secondary)", border: "1px solid var(--cds-border-subtle)" },
};

const sizes: Record<ButtonSize, React.CSSProperties> = {
  sm: { height: 32, padding: "0 14px", fontSize: 13, gap: 6 },
  md: { height: 40, padding: "0 16px", fontSize: 14, gap: 8 },
};

export default function Button({
  variant = "primary", size = "sm", loading = false,
  leftIcon, children, disabled, style, ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;
  return (
    <button
      disabled={isDisabled}
      aria-disabled={isDisabled}
      style={{ ...base, ...variants[variant], ...sizes[size], opacity: isDisabled ? 0.4 : 1, cursor: isDisabled ? "not-allowed" : "pointer", ...style }}
      {...props}
    >
      {loading ? (
        <svg className="animate-spin" style={{ width: 14, height: 14, flexShrink: 0 }}
          xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      ) : leftIcon}
      {children}
    </button>
  );
}
