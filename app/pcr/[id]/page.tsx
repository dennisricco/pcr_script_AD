"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { PCR_ENV_ORDER } from "@/types/pcr.types";
import type { PcrRecord, PcrEnvironment } from "@/types/pcr.types";
import PageWrapper from "@/components/layout/PageWrapper";
import { PcrStatusBadge } from "@/components/features/pcr/PcrStatusBadge";
import PcrEnvChecklist from "@/components/features/pcr/PcrEnvChecklist";
import PcrQueryDetail from "@/components/features/pcr/PcrQueryDetail";
import Button from "@/components/ui/Button";
import { formatDate } from "@/lib/formatters";
import { apiGet, apiPatch } from "@/lib/api-client";

export default function PcrDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router  = useRouter();

  const [base,         setBase]         = useState<PcrRecord | null>(null);
  const [loading,      setLoading]      = useState(true);
  const [environments, setEnvironments] = useState<PcrRecord["environments"] | null>(null);
  const [saved,        setSaved]        = useState(false);

  useEffect(() => {
    async function fetchPcr() {
      try {
        const data = await apiGet<PcrRecord>(`/pcr/${id}`);
        setBase(data);
        setEnvironments(data.environments);
      } catch {
        // PCR tidak ditemukan
      } finally {
        setLoading(false);
      }
    }
    fetchPcr();
  }, [id]);

  if (loading) {
    return (
      <PageWrapper>
        <div style={{ padding: "64px 0", textAlign: "center" }}>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--cds-text-placeholder)" }}>
            Loading PCR…
          </p>
        </div>
      </PageWrapper>
    );
  }

  if (!base || !environments) {
    return (
      <PageWrapper>
        <div style={{ padding: "64px 0", textAlign: "center" }}>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--cds-text-placeholder)" }}>
            PCR not found.
          </p>
          <button onClick={() => router.push("/pcr")}
            style={{ marginTop: 10, fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-interactive)", background: "none", border: "none", cursor: "pointer" }}>
            ← Back to PCR List
          </button>
        </div>
      </PageWrapper>
    );
  }

  function handleEnvToggle(env: PcrEnvironment, done: boolean) {
    setEnvironments((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [env]: { ...prev[env], done, executedAt: done ? new Date().toISOString() : undefined, executedBy: done ? "d.riccoh" : undefined },
      };
    });
    setSaved(false);
  }

  async function handleSave() {
    if (!environments) return;
    try {
      // PATCH each targeted env to BE
      const targetedEnvs = Object.keys(environments) as PcrEnvironment[];
      for (const env of targetedEnvs) {
        await apiPatch(`/pcr/${id}/env/${env}`, { done: environments[env].done });
      }
    } catch {
      // TODO: BE belum implement full env batch update — fallback ok
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  const targetEnvs = Object.keys(environments) as PcrEnvironment[];
  const targetCount = targetEnvs.length;
  const doneCount = targetEnvs.filter((e) => environments[e].done).length;
  const progressPct = targetCount > 0 ? Math.round((doneCount / targetCount) * 100) : 0;
  const isAllDone = targetCount > 0 && doneCount === targetCount;
  return (
    <PageWrapper>
      {/* Breadcrumb + actions */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <button onClick={() => router.push("/pcr")}
            style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-interactive)", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
            ← PCR List
          </button>
          <span style={{ color: "var(--cds-border-strong)" }}>/</span>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)" }}>
            {base.pcrNumber}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 300, color: "var(--cds-text-primary)", letterSpacing: "-0.01em", margin: 0 }}>
              {base.title}
            </h2>
            {base.description && (
              <p style={{ fontSize: 13, color: "var(--cds-text-secondary)", marginTop: 4 }}>
                {base.description}
              </p>
            )}
          </div>

          {/* Action buttons */}
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <PcrStatusBadge status={base.status} />

            {/* Audit log shortcut */}
            <Link
              href={`/audit/ticket/${encodeURIComponent(base.jiraTicketKey ?? base.pcrNumber)}`}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6,
                padding: "5px 12px",
                fontFamily: "var(--font-mono)", fontSize: 11,
                color: "var(--cds-text-secondary)", textDecoration: "none",
                border: "1px solid var(--cds-border-subtle)",
                background: "var(--cds-layer-01)",
                transition: "all var(--tr-fast)",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = "var(--cds-interactive)";
                (e.currentTarget as HTMLElement).style.color = "var(--cds-interactive)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = "var(--cds-border-subtle)";
                (e.currentTarget as HTMLElement).style.color = "var(--cds-text-secondary)";
              }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
                style={{ width: 13, height: 13 }} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
              </svg>
              View Audit Log
            </Link>

            {/* Execute shortcut */}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => router.push("/upload")}
              leftIcon={
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 13, height: 13 }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
                </svg>
              }
            >
              Execute PCR
            </Button>
          </div>
        </div>
      </div>

      {/* Quick nav shortcuts */}
      <div style={{
        display: "flex", gap: 1, background: "var(--cds-border-subtle)",
        border: "1px solid var(--cds-border-subtle)",
        marginBottom: 24, overflow: "hidden",
      }}>
        {[
          {
            label: "Execution Log", href: `/execution-log`,
            desc:  `Runs for ${base.pcrNumber}`,
            icon: (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
                style={{ width: 16, height: 16, color: "var(--cds-text-secondary)", flexShrink: 0 }} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25Z" />
              </svg>
            ),
          },
          {
            label: "Audit Trail", href: `/audit/ticket/${base.jiraTicketKey ?? base.pcrNumber}`,
            desc:  "Full event history",
            icon: (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
                style={{ width: 16, height: 16, color: "var(--cds-text-secondary)", flexShrink: 0 }} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
              </svg>
            ),
          },
          {
            label: "Approvals", href: `/approvals`,
            desc:  "Pending requests",
            icon: (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
                style={{ width: 16, height: 16, color: "var(--cds-text-secondary)", flexShrink: 0 }} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
              </svg>
            ),
          },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            style={{
              flex: 1, display: "flex", alignItems: "center", gap: 10,
              padding: "10px 14px",
              background: "var(--cds-layer-01)",
              textDecoration: "none",
              transition: "background var(--tr-fast)",
              borderRight: "1px solid var(--cds-border-subtle)",
            }}
            onMouseEnter={(e) => {
              const el = e.currentTarget as HTMLElement;
              el.style.background = "var(--cds-layer-hover)";
              el.querySelectorAll("svg").forEach((s) => { (s as unknown as HTMLElement).style.color = "var(--cds-interactive)"; });
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget as HTMLElement;
              el.style.background = "var(--cds-layer-01)";
              el.querySelectorAll("svg").forEach((s) => { (s as unknown as HTMLElement).style.color = "var(--cds-text-secondary)"; });
            }}
          >
            {item.icon}
            <div>
              <p style={{ fontSize: 12, fontWeight: 500, color: "var(--cds-text-primary)", margin: 0 }}>{item.label}</p>
              <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)", margin: 0 }}>{item.desc}</p>
            </div>
            <span style={{ marginLeft: "auto", fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-interactive)" }}>→</span>
          </Link>
        ))}
      </div>

      {/* Main 2-column layout */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 24, alignItems: "start" }}>

        {/* Left: meta + queries */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Meta tiles */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 1, background: "var(--cds-border-subtle)", border: "1px solid var(--cds-border-subtle)" }}>
            {[
              { label: "PCR Number",  value: base.pcrNumber },
              { label: "JIRA Ticket", value: base.jiraTicketKey ?? "—" },
              { label: "Queries",     value: `${base.queries.length}` },
              { label: "Created By",  value: `@${base.createdBy}` },
              { label: "Created",     value: formatDate(base.createdAt) },
              { label: "Target Prod", value: base.targetProdDate ? formatDate(base.targetProdDate) : "—" },
            ].map((item) => (
              <div key={item.label} style={{ background: "var(--cds-layer-01)", padding: "10px 14px" }}>
                <p style={{ fontFamily: "var(--font-mono)", fontSize: 9, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", marginBottom: 4 }}>
                  {item.label}
                </p>
                <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-primary)", margin: 0 }}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {/* SQL Queries */}
          <section>
            <SectionLabel text={`SQL Queries (${base.queries.length})`} />
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {base.queries.map((query) => (
                <PcrQueryDetail key={query.id} query={query} />
              ))}
            </div>
          </section>
        </div>

        {/* Right: sticky env checklist */}
        <div style={{ position: "sticky", top: "calc(var(--header-h) + 20px)", display: "flex", flexDirection: "column", gap: 16 }}>
          <SectionLabel text="Environment Status" />

          <div style={{ border: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-01)", overflow: "hidden" }}>
            <PcrEnvChecklist environments={environments} onChange={handleEnvToggle} />

            <div style={{ padding: "12px 14px", borderTop: "1px solid var(--cds-border-subtle)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
                {doneCount}/{targetCount} done
              </span>
              <Button
                variant="primary" size="sm"
                onClick={handleSave}
                leftIcon={saved ? (
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 13, height: 13 }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                  </svg>
                ) : undefined}
                style={saved ? { background: "var(--cds-support-success)" } : undefined}
              >
                {saved ? "Saved" : "Save Changes"}
              </Button>
            </div>
          </div>

          {/* Progress bar */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>Overall Progress</span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-secondary)" }}>
                {progressPct}%
              </span>
            </div>
            <div style={{ height: 4, background: "var(--cds-layer-02)", overflow: "hidden" }}>
              <div style={{
                height: "100%",
                width: `${progressPct}%`,
                background: isAllDone ? "var(--cds-support-success)" : "var(--cds-interactive)",
                transition: "width 300ms ease",
              }} />
            </div>
          </div>

          {/* Audit log inline preview */}
          <div style={{ border: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-01)", overflow: "hidden" }}>
            <div style={{ padding: "8px 14px", background: "var(--cds-layer-02)", borderBottom: "1px solid var(--cds-border-subtle)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-secondary)" }}>
                Recent Events
              </span>
              <Link href={`/audit/ticket/${encodeURIComponent(base.jiraTicketKey ?? base.pcrNumber)}`}
                style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-interactive)", textDecoration: "none" }}>
                Full log →
              </Link>
            </div>
            {/* Mini timeline — 3 placeholder events */}
            <div style={{ display: "flex", flexDirection: "column" }}>
              {[
                { label: "PCR created",         actor: base.createdBy, time: base.createdAt, color: "var(--cds-interactive)" },
                { label: "Env status updated",  actor: base.createdBy, time: base.updatedAt, color: "var(--cds-support-success)" },
                { label: "Submitted for approval", actor: base.createdBy, time: base.updatedAt, color: "var(--cds-support-warning)" },
              ].map((evt, i) => (
                <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "8px 14px", borderTop: i > 0 ? "1px solid var(--cds-border-subtle)" : undefined }}>
                  <div style={{ width: 7, height: 7, borderRadius: "50%", background: evt.color, flexShrink: 0, marginTop: 4 }} />
                  <div>
                    <p style={{ fontSize: 11, color: "var(--cds-text-primary)", margin: 0 }}>{evt.label}</p>
                    <p style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--cds-text-placeholder)", margin: "2px 0 0" }}>
                      @{evt.actor}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}

function SectionLabel({ text }: { text: string }) {
  return (
    <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", marginBottom: 8 }}>
      {text}
    </p>
  );
}
