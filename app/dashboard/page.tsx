"use client";

/**
 * Dashboard — PCR Command Center.
 * Data source: real API calls with graceful fallback to mock data.
 */

import { useState, useEffect } from "react";
import Link from "next/link";
import PageWrapper from "@/components/layout/PageWrapper";
import DashboardStatTiles from "@/components/features/dashboard/DashboardStatTiles";
import DashboardUrgentPcr from "@/components/features/dashboard/DashboardUrgentPcr";
import type { UrgentPcr } from "@/components/features/dashboard/DashboardUrgentPcr";
import DashboardRecentActivity from "@/components/features/dashboard/DashboardRecentActivity";
import DashboardEnvChart from "@/components/features/dashboard/DashboardEnvChart";
import type { EnvData } from "@/components/features/dashboard/DashboardEnvChart";
import Button from "@/components/ui/Button";
import { apiGet } from "@/lib/api-client";
import type { AuditEvent } from "@/types/audit.types";

function SectionHeader({
  title,
  action,
}: {
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "10px 16px",
      borderBottom: "1px solid var(--cds-border-subtle)",
      background: "var(--cds-layer-02)",
    }}>
      <span style={{
        fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600,
        letterSpacing: "0.08em", textTransform: "uppercase",
        color: "var(--cds-text-secondary)",
      }}>
        {title}
      </span>
      {action}
    </div>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      border: "1px solid var(--cds-border-subtle)",
      background: "var(--cds-layer-01)",
      overflow: "hidden",
    }}>
      {children}
    </div>
  );
}

export default function DashboardPage() {
  const now = new Date();
  const greeting = now.getHours() < 12 ? "Good morning" : now.getHours() < 18 ? "Good afternoon" : "Good evening";

  // Dashboard data — real API
  const [summary, setSummary] = useState<{
    totalActive: number; totalActiveDelta?: number;
    pendingApproval: number; prodToday: number;
    overdue: number; completedThisMonth: number;
  }>({ totalActive: 0, pendingApproval: 0, prodToday: 0, overdue: 0, completedThisMonth: 0 });
  const [urgentPcrs,      setUrgentPcrs]      = useState<UrgentPcr[]>([]);
  const [recentActivity,  setRecentActivity]  = useState<AuditEvent[]>([]);
  const [envDistribution, setEnvDistribution] = useState<EnvData[]>([]);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const [pcrData, approvalData] = await Promise.all([
          apiGet<{ data: unknown[]; total: number }>("/pcr?pageSize=5&status=in_progress"),
          apiGet<{ data: unknown[]; total: number }>("/approvals?status=PENDING&pageSize=1"),
        ]);
        setSummary((prev) => ({
          ...prev,
          totalActive:     pcrData.total ?? 0,
          pendingApproval: approvalData.total ?? 0,
        }));
        setUrgentPcrs(pcrData.data as UrgentPcr[] ?? []);
      } catch {
        // silently ignore — dashboard is non-critical
      }
    }
    fetchDashboard();
  }, []);

  return (
    <PageWrapper>
      {/* Page header */}
      <div style={{ marginBottom: 24, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 300, color: "var(--cds-text-primary)", letterSpacing: "-0.01em", margin: 0 }}>
            {greeting}
          </h2>
          <p style={{ fontSize: 13, color: "var(--cds-text-secondary)", marginTop: 3 }}>
            Here's the current state of your PCR pipeline.
          </p>
        </div>

        <Link href="/pcr/add">
          <Button
            variant="primary"
            leftIcon={
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 14, height: 14 }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
            }
          >
            Add PCR
          </Button>
        </Link>
      </div>

      {/* Stat tiles */}
      <div style={{ marginBottom: 24 }}>
        <DashboardStatTiles summary={summary} />
      </div>

      {/* Two column layout */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 20, alignItems: "start" }}>

        {/* Left: Urgent PCRs */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <Panel>
            <SectionHeader
              title={`Needs Attention (${urgentPcrs.length})`}
              action={
                <Link href="/pcr" style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-interactive)", textDecoration: "none" }}>
                  View all →
                </Link>
              }
            />
            <DashboardUrgentPcr items={urgentPcrs} />
          </Panel>

          {/* Quick actions */}
          <Panel>
            <SectionHeader title="Quick Actions" />
            <div style={{
              display: "grid", gridTemplateColumns: "1fr 1fr",
              gap: 1, background: "var(--cds-border-subtle)",
            }}>
              {[
                {
                  label: "PCR List", href: "/pcr", desc: "View all PCR records",
                  icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 18, height: 18, color: "var(--cds-interactive)" }}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" /></svg>,
                },
                {
                  label: "PCR Pipeline", href: "/upload", desc: "Execute a PCR",
                  icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 18, height: 18, color: "var(--cds-interactive)" }}><path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" /></svg>,
                },
                {
                  label: "Approvals", href: "/approvals", desc: "Review pending requests",
                  icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 18, height: 18, color: "var(--cds-support-success)" }}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" /></svg>,
                },
                {
                  label: "Execution Log", href: "/execution-log", desc: "Oracle DB commit history",
                  icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 18, height: 18, color: "var(--cds-text-secondary)" }}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25Z" /></svg>,
                },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{
                    display: "flex", alignItems: "flex-start", gap: 12,
                    padding: "14px 16px",
                    background: "var(--cds-layer-01)",
                    textDecoration: "none",
                    transition: "background var(--tr-fast)",
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-hover)"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-01)"; }}
                >
                  <span style={{ flexShrink: 0, marginTop: 1 }}>{item.icon}</span>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 500, color: "var(--cds-text-primary)", margin: 0 }}>
                      {item.label}
                    </p>
                    <p style={{ fontSize: 11, color: "var(--cds-text-placeholder)", margin: "2px 0 0", fontFamily: "var(--font-mono)" }}>
                      {item.desc}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </Panel>
        </div>

        {/* Right: Recent activity + env chart */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Recent activity */}
          <Panel>
            <SectionHeader
              title="Recent Activity"
              action={
                <Link href="/audit" style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-interactive)", textDecoration: "none" }}>
                  Full log →
                </Link>
              }
            />
            <DashboardRecentActivity events={recentActivity} />
          </Panel>

          {/* Environment distribution */}
          <Panel>
            <SectionHeader title="Environment Coverage" />
            <div style={{ padding: "4px 0 2px" }}>
              <DashboardEnvChart data={envDistribution} />
            </div>
            <div style={{
              padding: "8px 16px",
              borderTop: "1px solid var(--cds-border-subtle)",
            }}>
              <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)", margin: 0 }}>
                Based on {summary.totalActive} active PCRs
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </PageWrapper>
  );
}
