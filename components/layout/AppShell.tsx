"use client";

import { usePathname } from "next/navigation";
import { ThemeProvider } from "@/contexts/ThemeContext";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";

const AUTH_ROUTES = ["/login", "/register", "/forgot-password"];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuth   = AUTH_ROUTES.some((r) => pathname.startsWith(r));

  if (isAuth) {
    return (
      <ThemeProvider>
        <div style={{
        minHeight: "100dvh",
        display: "flex",
        background: "var(--cds-background)",
        color: "var(--cds-text-primary)",
        fontFamily: "var(--font-sans)",
      }}>
        {/* Left panel — branding */}
        <div style={{
          width: 420,
          flexShrink: 0,
          background: "var(--cds-layer-01)",
          borderRight: "1px solid var(--cds-border-subtle)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "40px 48px",
        }}>
          {/* Logo + brand */}
          <div>
            {/* Logo only — no text */}
          <div style={{ marginBottom: 48, overflow: "hidden" }}>
            <img
              src="/Logo AD_dark.png"
              alt="AD Logo"
              style={{
                height: 120,
                width: "auto",
                objectFit: "contain",
                objectPosition: "left center",
                display: "block",
                transform: "scale(2.5)",
                transformOrigin: "left center",
              }}
            />
          </div>
            <h1 style={{ fontSize: 28, fontWeight: 300, color: "var(--cds-text-primary)", letterSpacing: "-0.02em", lineHeight: 1.3, marginBottom: 16 }}>
              JIRA to Oracle DB<br />Automation System
            </h1>
            <p style={{ fontSize: 14, color: "var(--cds-text-secondary)", lineHeight: 1.7, margin: 0 }}>
              Enterprise-grade PCR pipeline with multi-environment validation, approval workflow, and immutable audit trail.
            </p>
          </div>

          {/* Feature list */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16, margin: "40px 0" }}>
            {[
              {
                label: "Role-based access control",
                icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 14, height: 14 }}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" /></svg>,
              },
              {
                label: "Mandatory approval before PROD",
                icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 14, height: 14 }}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>,
              },
              {
                label: "Immutable audit trail",
                icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 14, height: 14 }}><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" /></svg>,
              },
              {
                label: "Real-time execution monitoring",
                icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 14, height: 14 }}><path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" /></svg>,
              },
            ].map((item) => (
              <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{
                  width: 28, height: 28, flexShrink: 0,
                  background: "var(--cds-layer-02)",
                  border: "1px solid var(--cds-border-subtle)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "var(--cds-interactive)",
                }}>
                  {item.icon}
                </div>
                <span style={{ fontSize: 13, color: "var(--cds-text-secondary)" }}>{item.label}</span>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
              Application Design
            </p>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)", marginTop: 4 }}>
              PCRAD v1.0 · Internal Use Only
            </p>
          </div>
        </div>

        {/* Right panel — form */}
        <div style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px 48px",
          overflowY: "auto",
        }}>
          <div style={{ width: "100%", maxWidth: 400 }}>
            {children}
          </div>
        </div>
      </div>
    </ThemeProvider>
    );
  }

  // App pages: sidebar + topbar shell
  return (
    <ThemeProvider>
      <Sidebar />
      <div style={{
        marginLeft: "var(--sidebar-w)",
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        background: "var(--cds-background)",
        color: "var(--cds-text-primary)",
        fontFamily: "var(--font-sans)",
      }}>
        <Topbar />
        <main style={{ flex: 1 }}>
          {children}
        </main>
      </div>
    </ThemeProvider>
  );
}
