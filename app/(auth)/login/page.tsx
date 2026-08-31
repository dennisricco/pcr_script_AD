"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";

/**
 * Login page — always uses real BE auth.
 */
const AUTH_MODE = "real" as const;

const inputStyle: React.CSSProperties = {
  width: "100%",
  height: 40,
  padding: "0 12px",
  fontFamily: "var(--font-sans)",
  fontSize: 14,
  color: "var(--cds-text-primary)",
  background: "var(--cds-layer-01)",
  border: "none",
  borderBottom: "1px solid var(--cds-border-strong)",
  outline: "none",
  transition: "border-color var(--tr-fast)",
};

export default function LoginPage() {
  const router = useRouter();
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (AUTH_MODE === "real") {
      // ── Real login via BE ──────────────────────────────────────────────────
      const { realLogin } = await import("@/lib/auth");
      const result = await realLogin(email, password);
      setLoading(false);
      if (!result.success) {
        setError(result.error);
        return;
      }
      router.push("/dashboard");
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
      {/* Header */}
      <div>
        <h2 style={{ fontSize: 24, fontWeight: 300, color: "var(--cds-text-primary)", letterSpacing: "-0.01em", margin: 0 }}>
          Sign in
        </h2>
        <p style={{ fontSize: 13, color: "var(--cds-text-secondary)", marginTop: 6 }}>
          Use your AD enterprise credentials to access the system.
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {/* Email */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label htmlFor="email" style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
            Username or Email
          </label>
          <input
            id="email"
            type="text"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="username atau name@ad.internal"
            required
            autoComplete="username"
            style={inputStyle}
            onFocus={(e) => { (e.target as HTMLInputElement).style.borderBottomColor = "var(--cds-interactive)"; }}
            onBlur={(e) => { (e.target as HTMLInputElement).style.borderBottomColor = "var(--cds-border-strong)"; }}
          />
        </div>

        {/* Password */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <label htmlFor="password" style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
              Password
            </label>
            <Link href="/forgot-password" style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-interactive)", textDecoration: "none" }}>
              Forgot password?
            </Link>
          </div>
          <div style={{ position: "relative" }}>
            <input
              id="password"
              type={showPass ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              autoComplete="current-password"
              style={{ ...inputStyle, paddingRight: 40 }}
              onFocus={(e) => { (e.target as HTMLInputElement).style.borderBottomColor = "var(--cds-interactive)"; }}
              onBlur={(e) => { (e.target as HTMLInputElement).style.borderBottomColor = "var(--cds-border-strong)"; }}
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              style={{
                position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
                background: "none", border: "none", cursor: "pointer",
                color: "var(--cds-text-placeholder)", padding: 2,
              }}
              aria-label={showPass ? "Hide password" : "Show password"}
            >
              {showPass ? (
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 16, height: 16 }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 16, height: 16 }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div style={{
            display: "flex", alignItems: "flex-start", gap: 10,
            padding: "10px 14px",
            background: "var(--cds-layer-01)",
            border: "1px solid var(--cds-support-error)",
            borderLeft: "3px solid var(--cds-support-error)",
          }}>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
              style={{ width: 14, height: 14, flexShrink: 0, marginTop: 1, color: "var(--cds-support-error)" }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
            </svg>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--cds-text-primary)", lineHeight: 1.5 }}>{error}</span>
          </div>
        )}

        {/* Submit */}
        <Button type="submit" variant="primary" loading={loading} style={{ width: "100%", height: 44, fontSize: 14 }}>
          Sign In
        </Button>
      </form>

      {/* Divider */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ flex: 1, height: 1, background: "var(--cds-border-subtle)" }} />
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>or</span>
        <div style={{ flex: 1, height: 1, background: "var(--cds-border-subtle)" }} />
      </div>

      {/* Register link */}
      <p style={{ textAlign: "center", fontSize: 13, color: "var(--cds-text-secondary)", margin: 0 }}>
        Don't have an account?{" "}
        <Link href="/register" style={{ color: "var(--cds-interactive)", textDecoration: "none", fontWeight: 500 }}>
          Request access
        </Link>
      </p>
    </div>
  );
}
