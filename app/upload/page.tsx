"use client";

/**
 * PCR Execution page — /upload (renamed to PCR Pipeline in nav)
 *
 * Purpose: Execute SQL queries from a saved PCR record against Oracle DB.
 * Data source: PCR records from DB (not JIRA).
 *
 * Flow:
 *  1. Select PCR from DB
 *  2. Select target environment
 *  3. Review SQL queries
 *  4. Confirm + Execute
 *  5. See real-time per-query status
 */

import Link from "next/link";
import { useState, useEffect } from "react";
import PageWrapper from "@/components/layout/PageWrapper";
import ExecutionRunner from "@/components/features/pipeline/ExecutionRunner";
import RecentRunsTable from "@/components/features/pipeline/RecentRunsTable";
import { getExecutionLogs } from "@/services/execution.service";
import type { ExecutionLogDetail } from "@/lib/mock/execution-log.mock";

export default function PcrPipelinePage() {
  const [recentRuns, setRecentRuns] = useState<ExecutionLogDetail[]>([]);

  useEffect(() => {
    async function fetchRecentRuns() {
      try {
        const result = await getExecutionLogs({ pageSize: 10 });
        setRecentRuns((result.data ?? []) as unknown as ExecutionLogDetail[]);
      } catch {
        setRecentRuns([]);
      }
    }
    fetchRecentRuns();
  }, []);
  return (
    <PageWrapper>
      {/* Page header */}
      <div style={{ marginBottom: 24, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 300, color: "var(--cds-text-primary)", letterSpacing: "-0.01em" }}>
            PCR Execution
          </h2>
          <p style={{ fontSize: 13, color: "var(--cds-text-secondary)", marginTop: 3 }}>
            Select a PCR from the database, choose an environment, review SQL, and execute against Oracle DB.
          </p>
        </div>

        <Link
          href="/pcr/add"
          style={{
            fontFamily: "var(--font-mono)", fontSize: 12,
            color: "var(--cds-interactive)", textDecoration: "none",
            padding: "6px 12px",
            border: "1px solid var(--cds-interactive)",
            whiteSpace: "nowrap",
          }}
        >
          + Add New PCR
        </Link>
      </div>

      {/* Security warning */}
      <div style={{
        display: "flex", alignItems: "flex-start", gap: 10,
        padding: "10px 14px", marginBottom: 24,
        background: "var(--cds-tag-red-bg)",
        borderLeft: "3px solid var(--cds-support-error)",
      }}>
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
          style={{ width: 14, height: 14, flexShrink: 0, marginTop: 2, color: "var(--cds-support-error)" }} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
        </svg>
        <p style={{ fontSize: 12, color: "var(--cds-tag-red-text)", lineHeight: 1.6, margin: 0 }}>
          <strong>Production execution is irreversible.</strong> All SQL queries are executed directly against Oracle DB.
          Ensure you have the necessary approval before proceeding to Production environment.
          All executions are recorded in the immutable Audit Log.
        </p>
      </div>

      {/* Main execution panel */}
      <div style={{ maxWidth: 900 }}>
        <ExecutionRunner />
      </div>

      {/* Recent runs */}
      <div style={{ maxWidth: 900, marginTop: 32 }}>
        <RecentRunsTable runs={recentRuns} />
      </div>
    </PageWrapper>
  );
}
