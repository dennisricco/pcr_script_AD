"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import type { UserRole } from "@/types/auth.types";
import { apiPost } from "@/lib/api-client";

const inputStyle: React.CSSProperties = {
  width: "100%", height: 40, padding: "0 12px",
  fontFamily: "var(--font-sans)", fontSize: 14,
  color: "var(--cds-text-primary)",
  background: "var(--cds-layer-01)",
  border: "none", borderBottom: "1px solid var(--cds-border-strong)",
  outline: "none", transition: "border-color var(--tr-fast)",
};

const ROLE_OPTIONS = [
  { value: "VIEWER",   label: "Viewer — read-only access" },
  { value: "OPERATOR", label: "Operator — can create & submit PCRs" },
];

const DEPT_OPTIONS = [
  { value: "",                   label: "Select department…" },
  { value: "IT Development",     label: "IT Development" },
  { value: "IT Architecture",    label: "IT Architecture" },
  { value: "IT Operations",      label: "IT Operations" },
  { value: "IT Infrastructure",  label: "IT Infrastructure" },
  { value: "Other",              label: "Other" },
];

export default function RegisterPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email,       setEmail]       = useState("");
  const [department,  setDepartment]  = useState("");
  const [role,        setRole]        = useState<UserRole>("VIEWER");
  const [password,    setPassword]    = useState("");
  const [confirm,     setConfirm]     = useState("");
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState<string | null>(null);
  const [success,     setSuccess]     = useState(false);

  const passwordStrength = password.length === 0 ? null
    : password.length < 6 ? "weak"
    : password.length < 10 ? "fair"
    : "strong";

  const strengthColor = { weak: "var(--cds-support-error)", fair: "var(--cds-support-warning)", strong: "var(--cds-support-success)" };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirm) { setError("Passwords do not match."); return; }
    if (password.length < 8)  { setError("Password must be at least 8 characters."); return; }
    if (!department)          { setError("Please select your department."); return; }

    setLoading(true);
    await new Promise((r) => setTimeout(r, 800));

    try {
      await apiPost("/users", {
        username:     email.split("@")[0],
        email,
        display_name: displayName,
        role,
        password,
      });
      setSuccess(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Registration failed.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 24, textAlign: "center" }}>
        <div style={{
          width: 56, height: 56, borderRadius: "50%",
          background: "rgba(25,128,56,0.12)",
          border: "2px solid var(--cds-support-success)",
          display: "flex", alignItems: "center", justifyContent: "center",
          margin: "0 auto",
        }}>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="var(--cds-support-success)" style={{ width: 24, height: 24 }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
          </svg>
        </div>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 300, color: "var(--cds-text-primary)", margin: 0 }}>Request Submitted</h2>
          <p style={{ fontSize: 13, color: "var(--cds-text-secondary)", marginTop: 8, lineHeight: 1.6 }}>
            Your access request has been sent to the system administrator.
            You will receive an email at <strong style={{ color: "var(--cds-text-primary)" }}>{email}</strong> once your account is approved.
          </p>
        </div>
        <Link href="/login" style={{
          display: "block", textAlign: "center", padding: "10px 0",
          background: "var(--cds-interactive)", color: "white",
          textDecoration: "none", fontSize: 14, fontWeight: 500,
        }}>
          Back to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <div>
        <h2 style={{ fontSize: 24, fontWeight: 300, color: "var(--cds-text-primary)", letterSpacing: "-0.01em", margin: 0 }}>
          Request Access
        </h2>
        <p style={{ fontSize: 13, color: "var(--cds-text-secondary)", marginTop: 6 }}>
          New accounts require administrator approval before activation.
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {/* Full name */}
        <Field label="Full Name *">
          <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g. Goldy Widiyanto" required style={inputStyle}
            onFocus={(e) => { (e.target as HTMLInputElement).style.borderBottomColor = "var(--cds-interactive)"; }}
            onBlur={(e) => { (e.target as HTMLInputElement).style.borderBottomColor = "var(--cds-border-strong)"; }} />
        </Field>

        {/* Email */}
        <Field label="AD Email Address *">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="name@ad.internal" required style={inputStyle}
            onFocus={(e) => { (e.target as HTMLInputElement).style.borderBottomColor = "var(--cds-interactive)"; }}
            onBlur={(e) => { (e.target as HTMLInputElement).style.borderBottomColor = "var(--cds-border-strong)"; }} />
        </Field>

        {/* Department */}
        <Field label="Department *">
          <Select options={DEPT_OPTIONS} value={department} onChange={setDepartment} ariaLabel="Select department" width="100%" />
        </Field>

        {/* Requested role */}
        <Field label="Requested Role" sub="Higher roles require additional justification">
          <Select options={ROLE_OPTIONS} value={role} onChange={(v) => setRole(v as UserRole)} ariaLabel="Select role" width="100%" />
        </Field>

        {/* Password */}
        <Field label="Password *">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters" required minLength={8} style={inputStyle}
            onFocus={(e) => { (e.target as HTMLInputElement).style.borderBottomColor = "var(--cds-interactive)"; }}
            onBlur={(e) => { (e.target as HTMLInputElement).style.borderBottomColor = "var(--cds-border-strong)"; }} />
          {passwordStrength && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
              <div style={{ flex: 1, height: 3, background: "var(--cds-layer-02)", overflow: "hidden" }}>
                <div style={{
                  height: "100%",
                  width: passwordStrength === "weak" ? "33%" : passwordStrength === "fair" ? "66%" : "100%",
                  background: strengthColor[passwordStrength],
                  transition: "width 200ms ease",
                }} />
              </div>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: strengthColor[passwordStrength], textTransform: "capitalize" }}>
                {passwordStrength}
              </span>
            </div>
          )}
        </Field>

        {/* Confirm password */}
        <Field label="Confirm Password *">
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
            placeholder="Re-enter your password" required style={{
              ...inputStyle,
              borderBottomColor: confirm && confirm !== password ? "var(--cds-support-error)" : "var(--cds-border-strong)",
            }}
            onFocus={(e) => { (e.target as HTMLInputElement).style.borderBottomColor = "var(--cds-interactive)"; }}
            onBlur={(e) => {
              (e.target as HTMLInputElement).style.borderBottomColor =
                confirm && confirm !== password ? "var(--cds-support-error)" : "var(--cds-border-strong)";
            }} />
          {confirm && confirm !== password && (
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-support-error)", marginTop: 4 }}>
              Passwords do not match
            </p>
          )}
        </Field>

        {/* Error */}
        {error && (
          <div style={{ padding: "10px 12px", background: "var(--cds-tag-red-bg)", borderLeft: "3px solid var(--cds-support-error)", fontSize: 13, color: "var(--cds-tag-red-text)" }}>
            {error}
          </div>
        )}

        <Button type="submit" variant="primary" loading={loading} style={{ width: "100%", height: 44, fontSize: 14 }}>
          Submit Access Request
        </Button>
      </form>

      <p style={{ textAlign: "center", fontSize: 13, color: "var(--cds-text-secondary)", margin: 0 }}>
        Already have an account?{" "}
        <Link href="/login" style={{ color: "var(--cds-interactive)", textDecoration: "none", fontWeight: 500 }}>
          Sign in
        </Link>
      </p>
    </div>
  );
}

function Field({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
        {label}
      </label>
      {sub && <p style={{ fontSize: 11, color: "var(--cds-text-placeholder)", margin: 0, marginTop: -2 }}>{sub}</p>}
      {children}
    </div>
  );
}
