"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "@/hooks/useTheme";
import { getRealSession, realLogout } from "@/lib/auth";
import type { RealSession } from "@/lib/auth";
import { useState, useEffect } from "react";

const PAGE_META: Record<string, { title: string; sub: string }> = {
  "/pcr/releases":  { title: "PCR Releases",  sub: "PCRs grouped by release — bulk execution" },
  "/pcr":           { title: "PCR List",      sub: "Production Change Requests" },
  "/dashboard":     { title: "Dashboard",      sub: "Command center" },
  "/upload":        { title: "PCR Pipeline",    sub: "Script review & execution workflow" },
  "/approvals":     { title: "Approvals",       sub: "Script execution authorization queue" },
  "/execution-log": { title: "Execution Log",   sub: "Oracle DB commit history" },
  "/audit":         { title: "Audit Log",        sub: "Immutable system event trail" },
  "/settings":      { title: "Settings",         sub: "User management & configuration" },
};

function getMeta(pathname: string) {
  for (const [k, v] of Object.entries(PAGE_META)) {
    if (pathname.startsWith(k)) return v;
  }
  return { title: "PCRAD", sub: "Automation dashboard" };
}

export default function Topbar() {
  const pathname = usePathname();
  const router   = useRouter();
  const { title, sub } = getMeta(pathname);
  const { theme, toggle } = useTheme();
  const isDark  = theme === "dark";

  // Delay session read until client-side to avoid hydration mismatch
  const [session, setSession] = useState<RealSession | null>(null);
  useEffect(() => {
    setSession(getRealSession());
  }, []);

  function handleLogout() {
    realLogout();
    router.replace("/login");
  }

  return (
    <header style={{
      height: "var(--header-h)",
      background: "var(--cds-background)",
      borderBottom: "1px solid var(--cds-border-subtle)",
      padding: "0 24px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      position: "sticky",
      top: 0,
      zIndex: 30,
      transition: "background var(--tr-base), border-color var(--tr-base)",
    }}>
      {/* Breadcrumb */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)" }}>
          pcrad
        </span>
        <span style={{ color: "var(--cds-border-strong)", fontSize: 12 }}>/</span>
        <span style={{ fontSize: 13, fontWeight: 500, color: "var(--cds-text-primary)" }}>
          {title}
        </span>
        <span style={{ color: "var(--cds-border-strong)", fontSize: 12, marginLeft: 2 }}>—</span>
        <span style={{ fontSize: 12, color: "var(--cds-text-placeholder)", marginLeft: 2 }}>
          {sub}
        </span>
      </div>

      {/* Right actions */}
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>

        {/* User info chip */}
        {session && (
          <div style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "4px 10px",
            background: "var(--cds-layer-01)",
            border: "1px solid var(--cds-border-subtle)",
          }}>
            <div style={{
              width: 22, height: 22, borderRadius: "50%",
              background: "var(--cds-interactive)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0,
            }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, fontWeight: 700, color: "white" }}>
                {session.user.displayName.split(" ").map((n) => n[0]).slice(0, 2).join("")}
              </span>
            </div>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)" }}>
              {session.user.displayName.split(" ")[0]}
            </span>
            <span style={{
              fontFamily: "var(--font-mono)", fontSize: 9,
              padding: "1px 6px",
              background: "var(--cds-tag-blue-bg)", color: "var(--cds-tag-blue-text)",
            }}>
              {session.user.role}
            </span>
          </div>
        )}

        {/* API status */}
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          padding: "4px 10px",
          background: "var(--cds-layer-01)",
          border: "1px solid var(--cds-border-subtle)",
          fontFamily: "var(--font-mono)", fontSize: 11,
          color: "var(--cds-text-secondary)",
        }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--cds-support-success)", flexShrink: 0 }} aria-hidden="true" />
          api:connected
        </div>

        {/* Theme toggle */}
        <button
          onClick={toggle}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          style={{
            width: 32, height: 32,
            display: "flex", alignItems: "center", justifyContent: "center",
            background: "var(--cds-layer-01)",
            border: "1px solid var(--cds-border-subtle)",
            color: "var(--cds-text-secondary)",
            cursor: "pointer",
            transition: "background var(--tr-fast), color var(--tr-fast)",
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-hover)"; (e.currentTarget as HTMLElement).style.color = "var(--cds-text-primary)"; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-01)"; (e.currentTarget as HTMLElement).style.color = "var(--cds-text-secondary)"; }}
        >
          {isDark ? (
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 15, height: 15 }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 15, height: 15 }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
            </svg>
          )}
        </button>

        {/* Logout */}
        {session && (
          <button
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            style={{
              width: 32, height: 32,
              display: "flex", alignItems: "center", justifyContent: "center",
              background: "var(--cds-layer-01)",
              border: "1px solid var(--cds-border-subtle)",
              color: "var(--cds-text-secondary)",
              cursor: "pointer",
              transition: "all var(--tr-fast)",
            }}
            onMouseEnter={(e) => {
              const el = e.currentTarget as HTMLElement;
              el.style.background = "var(--cds-tag-red-bg)";
              el.style.color = "var(--cds-support-error)";
              el.style.borderColor = "rgba(218,30,40,0.3)";
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget as HTMLElement;
              el.style.background = "var(--cds-layer-01)";
              el.style.color = "var(--cds-text-secondary)";
              el.style.borderColor = "var(--cds-border-subtle)";
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 15, height: 15 }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 9V5.25A2.25 2.25 0 0 1 10.5 3h6a2.25 2.25 0 0 1 2.25 2.25v13.5A2.25 2.25 0 0 1 16.5 21h-6a2.25 2.25 0 0 1-2.25-2.25V15m-3 0-3-3m0 0 3-3m-3 3H15" />
            </svg>
          </button>
        )}
      </div>
    </header>
  );
}
