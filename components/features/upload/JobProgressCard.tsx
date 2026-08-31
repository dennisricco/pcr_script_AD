"use client";

import { JobStatusBadge } from "@/components/ui/Badge";
import type { JobStatusResponse } from "@/types/upload.types";
import { formatDateTime } from "@/lib/formatters";

interface JobProgressCardProps {
  title: string;
  jobData: JobStatusResponse | null;
  isPolling: boolean;
  progress: number;
  error: string | null;
}

export default function JobProgressCard({ title, jobData, isPolling, progress, error }: JobProgressCardProps) {
  const status = jobData?.status ?? "idle";
  const active = isPolling || status === "completed" || status === "failed";

  const barColor =
    status === "completed" ? "var(--cds-support-success)" :
    status === "failed"    ? "var(--cds-support-error)"   :
    "var(--cds-interactive)";

  return (
    <div style={{ border: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-01)", overflow: "hidden" }}>
      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "12px 16px",
        borderBottom: active ? "1px solid var(--cds-border-subtle)" : undefined,
      }}>
        <span style={{ fontSize: 12, fontWeight: 500, color: "var(--cds-text-primary)", fontFamily: "var(--font-mono)" }}>
          {title}
        </span>
        <JobStatusBadge status={status} />
      </div>

      {/* Progress */}
      {active && (
        <div style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ fontSize: 11, color: "var(--cds-text-placeholder)", fontFamily: "var(--font-mono)" }}>
              {jobData?.message ?? "processing…"}
            </span>
            <span style={{ fontSize: 11, fontWeight: 600, color: "var(--cds-text-secondary)", fontFamily: "var(--font-mono)" }}>
              {progress}%
            </span>
          </div>
          <div style={{ height: 3, background: "var(--cds-layer-02)", overflow: "hidden" }}
            role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${title} progress`}>
            <div style={{ height: "100%", width: `${progress}%`, background: barColor, transition: "width 500ms ease" }} />
          </div>
          {jobData && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 4 }}>
              {jobData.startedAt ? (
                <div>
                  <p style={{ fontSize: 10, color: "var(--cds-text-placeholder)", fontFamily: "var(--font-mono)", marginBottom: 2 }}>STARTED</p>
                  <p style={{ fontSize: 11, color: "var(--cds-text-secondary)", fontFamily: "var(--font-mono)" }}>{formatDateTime(jobData.startedAt)}</p>
                </div>
              ) : null}
              {jobData.finishedAt ? (
                <div>
                  <p style={{ fontSize: 10, color: "var(--cds-text-placeholder)", fontFamily: "var(--font-mono)", marginBottom: 2 }}>FINISHED</p>
                  <p style={{ fontSize: 11, color: "var(--cds-text-secondary)", fontFamily: "var(--font-mono)" }}>{formatDateTime(jobData.finishedAt)}</p>
                </div>
              ) : null}
            </div>
          )}
        </div>
      )}

      {/* Error */}
      {(error ?? jobData?.errorDetail) && (
        <div style={{
          margin: "0 16px 12px", padding: "8px 12px",
          background: "var(--cds-tag-red-bg)",
          borderLeft: "3px solid var(--cds-support-error)",
          fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--cds-tag-red-text)",
        }}>
          {error ?? jobData?.errorDetail}
        </div>
      )}

      {/* Idle */}
      {status === "idle" && !error && (
        <div style={{ padding: "12px 16px" }}>
          <p style={{ fontSize: 11, color: "var(--cds-text-placeholder)", fontFamily: "var(--font-mono)" }}>
            — waiting for trigger
          </p>
        </div>
      )}
    </div>
  );
}
