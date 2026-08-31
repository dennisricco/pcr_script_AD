/**
 * Ticket Query Log page — /audit/ticket/[ticketKey]
 *
 * Shows the complete pipeline journey of a single JIRA ticket.
 * This is the primary answer to "where is my query and what happened?"
 *
 * Accessible to OPERATOR+ (not just ADMIN) so operators can track
 * their own submissions without needing full audit log access.
 */

import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTicketPipelineLog } from "@/services/audit.service";
import PageWrapper from "@/components/layout/PageWrapper";
import TicketQueryLog from "@/components/features/audit/TicketQueryLog";
import ErrorAlert from "@/components/ui/ErrorAlert";
import { Skeleton } from "@/components/ui/SkeletonLoader";

type PageParams = Promise<{ ticketKey: string }>;

async function QueryLogContent({ ticketKey }: { ticketKey: string }) {
  try {
    const log = await getTicketPipelineLog(ticketKey);
    return <TicketQueryLog log={log} />;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error.";
    if (message.includes("404") || message.includes("not found")) {
      notFound();
    }
    return <ErrorAlert title="Tidak dapat memuat Query Log" message={message} />;
  }
}

function QueryLogSkeleton() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div style={{ padding: "20px 24px", border: "1px solid var(--cds-border-subtle)" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8 }}>
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <Skeleton style={{ width: 28, height: 28, borderRadius: "50%" }} />
              <Skeleton style={{ width: 64, height: 10 }} />
              <Skeleton style={{ width: 48, height: 9 }} />
            </div>
          ))}
        </div>
      </div>
      <div style={{ border: "1px solid var(--cds-border-subtle)", padding: "20px" }}>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} style={{ display: "flex", gap: 14, marginBottom: 24 }}>
            <Skeleton style={{ width: 10, height: 10, borderRadius: "50%", flexShrink: 0, marginTop: 4 }} />
            <div style={{ flex: 1 }}>
              <Skeleton style={{ height: 13, width: 200, marginBottom: 6 }} />
              <Skeleton style={{ height: 11, width: 140, marginBottom: 4 }} />
              <Skeleton style={{ height: 11, width: "90%" }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function TicketQueryLogPage({
  params,
}: {
  params: PageParams;
}) {
  const { ticketKey } = await params;
  const decodedKey    = decodeURIComponent(ticketKey).toUpperCase();

  return (
    <PageWrapper>
      <div style={{ marginBottom: 24, display: "flex", alignItems: "center", gap: 12 }}>
        <a href="/audit"
          style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-interactive)", textDecoration: "none" }}>
          ← Audit Log
        </a>
        <span style={{ color: "var(--cds-border-strong)" }}>/</span>
        <h2 style={{ fontSize: 20, fontWeight: 300, color: "var(--cds-text-primary)", letterSpacing: "-0.01em", margin: 0 }}>
          Query Log
        </h2>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 14, fontWeight: 600, color: "var(--cds-interactive)" }}>
          {decodedKey}
        </span>
      </div>

      <Suspense fallback={<QueryLogSkeleton />}>
        <QueryLogContent ticketKey={decodedKey} />
      </Suspense>
    </PageWrapper>
  );
}
