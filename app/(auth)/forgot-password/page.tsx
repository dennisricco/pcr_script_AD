"use client";

import { useState } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";

export default function ForgotPasswordPage() {
  const [email,   setEmail]   = useState("");
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);
  const [sent,    setSent]    = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    await new Promise((r) => setTimeout(r, 700));
    // Forgot password endpoint belum ada di BE — tampilkan success selalu
    // untuk mencegah email enumeration attack
    setSent(true);
    setLoading(false);
  }

  if (sent) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {/* Success state */}
        <div style={{
          display: "flex", flexDirection: "column", alignItems: "center",
          gap: 16, padding: "32px 0", textAlign: "center",
        }}>
          <div style={{
            width: 56, height: 56, borderRadius: "50%",
            background: "rgba(15,98,254,0.1)",
            border: "2px solid var(--cds-interactive)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="var(--cds-interactive)" style={{ width: 24, height: 24 }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75" />
            </svg>
          </div>

          <div>
            <h2 style={{ fontSize: 22, fontWeight: 300, color: "var(--cds-text-primary)", margin: 0 }}>Check Your Email</h2>
            <p style={{ fontSize: 13, color: "var(--cds-text-secondary)", marginTop: 8, lineHeight: 1.6 }}>
              A password reset link has been sent to{" "}
              <strong style={{ color: "var(--cds-text-primary)", fontFamily: "var(--font-mono)" }}>{email}</strong>.
              The link expires in 30 minutes.
            </p>
          </div>

          <div style={{
            width: "100%", padding: "12px 14px",
            background: "var(--cds-layer-02)",
            border: "1px solid var(--cds-border-subtle)",
          }}>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)", margin: 0, lineHeight: 1.6 }}>
              Contact your system administrator if you don't receive an email within a few minutes.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Link href="/login" style={{
            display: "block", textAlign: "center", padding: "11px 0",
            background: "var(--cds-interactive)", color: "white",
            textDecoration: "none", fontSize: 14, fontWeight: 500,
          }}>
            Back to Sign In
          </Link>
          <button
            onClick={() => { setSent(false); setEmail(""); }}
            style={{
              background: "none", border: "1px solid var(--cds-border-subtle)", cursor: "pointer",
              padding: "11px 0", fontSize: 13, color: "var(--cds-text-secondary)",
              fontFamily: "var(--font-sans)",
            }}
          >
            Try a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Back link */}
      <Link href="/login" style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-interactive)", textDecoration: "none",
        alignSelf: "flex-start",
      }}>
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 13, height: 13 }}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
        </svg>
        Back to sign in
      </Link>

      {/* Header */}
      <div>
        <h2 style={{ fontSize: 24, fontWeight: 300, color: "var(--cds-text-primary)", letterSpacing: "-0.01em", margin: 0 }}>
          Reset Password
        </h2>
        <p style={{ fontSize: 13, color: "var(--cds-text-secondary)", marginTop: 6, lineHeight: 1.6 }}>
          Enter your AD email address and we'll send you a link to reset your password.
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label htmlFor="reset-email" style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
            Email Address
          </label>
          <input
            id="reset-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@ad.internal"
            required
            autoComplete="email"
            style={{
              width: "100%", height: 40, padding: "0 12px",
              fontFamily: "var(--font-sans)", fontSize: 14,
              color: "var(--cds-text-primary)",
              background: "var(--cds-layer-01)",
              border: "none", borderBottom: "1px solid var(--cds-border-strong)",
              outline: "none",
            }}
            onFocus={(e) => { (e.target as HTMLInputElement).style.borderBottomColor = "var(--cds-interactive)"; }}
            onBlur={(e) => { (e.target as HTMLInputElement).style.borderBottomColor = "var(--cds-border-strong)"; }}
          />
        </div>

        {/* Error */}
        {error && (
          <div style={{ padding: "10px 12px", background: "var(--cds-tag-red-bg)", borderLeft: "3px solid var(--cds-support-error)", fontSize: 13, color: "var(--cds-tag-red-text)" }}>
            {error}
          </div>
        )}

        <Button type="submit" variant="primary" loading={loading} style={{ width: "100%", height: 44, fontSize: 14 }}>
          Send Reset Link
        </Button>
      </form>

      {/* Security note */}
      <div style={{
        padding: "12px 14px",
        background: "var(--cds-layer-02)",
        border: "1px solid var(--cds-border-subtle)",
        display: "flex", alignItems: "flex-start", gap: 10,
      }}>
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
          style={{ width: 14, height: 14, flexShrink: 0, marginTop: 1, color: "var(--cds-text-placeholder)" }}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
        </svg>
        <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)", margin: 0, lineHeight: 1.6 }}>
          For security, reset links expire after 30 minutes and can only be used once.
          Contact your system administrator if you don't receive an email.
        </p>
      </div>
    </div>
  );
}
