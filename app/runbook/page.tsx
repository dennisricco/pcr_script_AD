import PageWrapper from "@/components/layout/PageWrapper";
import RunbookPanel from "@/components/features/runbook/RunbookPanel";

export const metadata = {
  title: "Runbook - PCRAD",
};

export default function RunbookPage() {
  return (
    <PageWrapper>
      {/* Header */}
      <div style={{ marginBottom: 24, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 300, color: "var(--cds-text-primary)", letterSpacing: "-0.01em", margin: 0 }}>
            Runbook
          </h2>
          <p style={{ fontSize: 13, color: "var(--cds-text-secondary)", marginTop: 3 }}>
            Manage Squads, Releases, and cherry-pick PCRs to organize sequenced executions.
          </p>
        </div>
      </div>
      <RunbookPanel />
    </PageWrapper>
  );
}
