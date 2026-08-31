/**
 * Global Audit Log page — /audit
 *
 * Displays every audit event in the system with full filtering.
 * Restricted to ADMIN role in production (enforced by middleware).
 * For development, the mock session provides ADMIN access.
 */

import { Suspense } from "react";
import { getAuditEvents } from "@/services/audit.service";
import { DEFAULT_PAGE_SIZE } from "@/lib/constants";
import PageWrapper from "@/components/layout/PageWrapper";
import AuditEventTable from "@/components/features/audit/AuditEventTable";
import AuditFilters from "@/components/features/audit/AuditFilters";
import ErrorAlert from "@/components/ui/ErrorAlert";
import { SkeletonTable, Skeleton } from "@/components/ui/SkeletonLoader";
import type { AuditAction, AuditOutcome } from "@/types/audit.types";

type SearchParamValue = string | string[] | undefined;
type PageSearchParams = Promise<Record<string, SearchParamValue>>;

async function AuditSection({ searchParams }: { searchParams: PageSearchParams }) {
  const params = await searchParams;
  const page       = Number(params.page ?? 1);
  const action     = params.action     as AuditAction  | undefined;
  const outcome    = params.outcome    as AuditOutcome | undefined;
  const actorId    = params.actorId    as string | undefined;
  const resourceId = params.resourceId as string | undefined;
  const dateFrom   = params.dateFrom   as string | undefined;
  const dateTo     = params.dateTo     as string | undefined;

  try {
    const { data: events, total } = await getAuditEvents({
      page, pageSize: DEFAULT_PAGE_SIZE,
      action, outcome, actorId, resourceId, dateFrom, dateTo,
    });

    return (
      <AuditEventTable
        events={events}
        total={total}
        page={page}
        pageSize={DEFAULT_PAGE_SIZE}
      />
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error.";
    return <ErrorAlert title="Tidak dapat memuat Audit Log" message={message} />;
  }
}

function AuditSkeleton() {
  return (
    <div style={{ border: "1px solid var(--cds-border-subtle)", overflow: "hidden" }}>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "var(--cds-layer-02)", borderBottom: "1px solid var(--cds-border-strong)" }}>
              {["Timestamp", "Action", "Outcome", "Actor", "Role", "Resource", "Description", "Corr ID"].map((h) => (
                <th key={h} style={{ padding: "10px 14px" }}>
                  <Skeleton style={{ height: 10, width: 60 }} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <SkeletonTable rows={12} cols={8} />
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AuditPage({
  searchParams,
}: {
  searchParams: PageSearchParams;
}) {
  return (
    <PageWrapper>
      {/* Page header */}
      <div style={{ marginBottom: 24, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 300, color: "var(--cds-text-primary)", letterSpacing: "-0.01em" }}>
            Audit Log
          </h2>
          <p style={{ fontSize: 13, color: "var(--cds-text-secondary)", marginTop: 3 }}>
            Immutable record of every action performed in the system. View-only.
          </p>
        </div>
        <AuditFilters />
      </div>

      {/* Immutability notice */}
      <div style={{
        display: "flex", alignItems: "flex-start", gap: 10,
        padding: "10px 14px", marginBottom: 20,
        background: "var(--cds-layer-02)",
        borderLeft: "3px solid var(--cds-border-strong)",
      }}>
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
          style={{ width: 13, height: 13, flexShrink: 0, marginTop: 2, color: "var(--cds-text-placeholder)" }} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
        </svg>
        <p style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--cds-text-placeholder)", lineHeight: 1.6 }}>
          This log is append-only. Records cannot be modified or deleted. All times are server-generated UTC timestamps.
          Use the Correlation ID to trace a complete pipeline run across multiple events.
        </p>
      </div>

      <Suspense fallback={<AuditSkeleton />}>
        <AuditSection searchParams={searchParams} />
      </Suspense>
    </PageWrapper>
  );
}
