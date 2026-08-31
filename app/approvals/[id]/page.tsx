/**
 * Approval Detail page — /approvals/[id]
 *
 * Both operators (read-only view of their own submission) and approvers
 * (decision panel) land here. The page fetches the approval record and
 * its linked script preview, then renders the appropriate panel based on
 * the current user's role and the request's ownership.
 */

import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getApprovalById } from "@/services/approval.service";
import { getScriptPreview } from "@/services/script.service";
import { getTicketPipelineLog } from "@/services/audit.service";
import PageWrapper from "@/components/layout/PageWrapper";
import ErrorAlert from "@/components/ui/ErrorAlert";
import ScriptPreviewPanel from "@/components/features/pipeline/ScriptPreviewPanel";
import ApprovalDecisionPanel from "@/components/features/approval/ApprovalDecisionPanel";
import AuditTimeline from "@/components/features/audit/AuditTimeline";
import { Skeleton } from "@/components/ui/SkeletonLoader";
import type { SessionUser } from "@/types/auth.types";

/** Temporary mock session — replace with real session retrieval. */
function getMockSession(): SessionUser {
  return {
    id:          "dev-approver-001",
    displayName: "Dev Approver",
    email:       "approver@pcrad.internal",
    role:        "APPROVER",
  };
}

type PageParams = Promise<{ id: string }>;

async function ApprovalDetailContent({ approvalId }: { approvalId: string }) {
  const user = getMockSession();

  let approval;
  try {
    approval = await getApprovalById(approvalId);
  } catch {
    notFound();
  }

  // Fetch the linked script preview and pipeline log in parallel.
  const [scriptResult, pipelineResult] = await Promise.allSettled([
    getScriptPreview(approval.previewId),
    getTicketPipelineLog(approval.ticketKeys[0]),
  ]);

  const script      = scriptResult.status      === "fulfilled" ? scriptResult.value      : null;
  const pipelineLog = pipelineResult.status === "fulfilled" ? pipelineResult.value : null;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 24, alignItems: "start" }}>
      {/* Left column — script content + pipeline log */}
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {/* Script preview */}
        <section>
          <SectionLabel text="Script Content" />
          {script ? (
            <ScriptPreviewPanel preview={script} readOnly />
          ) : (
            <div style={{ padding: "20px 16px", border: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-01)" }}>
              <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)" }}>
                Script preview unavailable.
              </p>
            </div>
          )}
        </section>

        {/* Pipeline log for the first ticket */}
        {pipelineLog && (
          <section>
            <SectionLabel text={`Query Log — ${pipelineLog.ticketKey}`} />
            <div style={{ border: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-01)", padding: "16px 20px" }}>
              <AuditTimeline events={pipelineLog.events} />
            </div>
          </section>
        )}
      </div>

      {/* Right column — decision panel */}
      <div style={{ position: "sticky", top: "calc(var(--header-h) + 24px)" }}>
        <SectionLabel text="Approval Decision" />
        <ApprovalDecisionPanelWrapper
          approval={approval}
          user={user}
        />
      </div>
    </div>
  );
}

/**
 * Wraps ApprovalDecisionPanel as a Client Component boundary.
 * The decision callbacks call the approval service on user action.
 */
import ApprovalDecisionPanelClient from "@/components/features/approval/ApprovalDecisionPanelClient";

function ApprovalDecisionPanelWrapper({
  approval,
  user,
}: {
  approval: import("@/types/approval.types").ApprovalRequest;
  user: SessionUser;
}) {
  return <ApprovalDecisionPanelClient approval={approval} user={user} />;
}

function SectionLabel({ text }: { text: string }) {
  return (
    <p style={{
      fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600,
      letterSpacing: "0.08em", textTransform: "uppercase",
      color: "var(--cds-text-placeholder)", marginBottom: 8,
    }}>
      {text}
    </p>
  );
}

function DetailSkeleton() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 24 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <Skeleton style={{ height: 380, width: "100%" }} />
        <Skeleton style={{ height: 200, width: "100%" }} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <Skeleton style={{ height: 160, width: "100%" }} />
        <Skeleton style={{ height: 120, width: "100%" }} />
        <Skeleton style={{ height: 80, width: "100%" }} />
      </div>
    </div>
  );
}

export default async function ApprovalDetailPage({
  params,
}: {
  params: PageParams;
}) {
  const { id } = await params;

  return (
    <PageWrapper>
      <div style={{ marginBottom: 24, display: "flex", alignItems: "center", gap: 12 }}>
        <a
          href="/approvals"
          style={{
            fontFamily: "var(--font-mono)", fontSize: 12,
            color: "var(--cds-interactive)", textDecoration: "none",
          }}
        >
          ← Approval Queue
        </a>
        <span style={{ color: "var(--cds-border-strong)" }}>/</span>
        <h2 style={{
          fontSize: 20, fontWeight: 300,
          color: "var(--cds-text-primary)", letterSpacing: "-0.01em",
          margin: 0,
        }}>
          Review Request
        </h2>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
          {id.slice(0, 8)}…
        </span>
      </div>

      <Suspense fallback={<DetailSkeleton />}>
        <ApprovalDetailContent approvalId={id} />
      </Suspense>
    </PageWrapper>
  );
}
