import type { ReactNode } from "react";
import type { JiraPriority, JiraStatus } from "@/types/jira.types";
import type { JobStatus } from "@/types/upload.types";
import type { ExecutionResult } from "@/types/execution.types";

type BadgeVariant = "blue" | "green" | "red" | "yellow" | "gray";

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  dot?: boolean;
}

const styles: Record<BadgeVariant, React.CSSProperties> = {
  blue:   { background: "var(--cds-tag-blue-bg)",   color: "var(--cds-tag-blue-text)" },
  green:  { background: "var(--cds-tag-green-bg)",  color: "var(--cds-tag-green-text)" },
  red:    { background: "var(--cds-tag-red-bg)",    color: "var(--cds-tag-red-text)" },
  yellow: { background: "var(--cds-tag-yellow-bg)", color: "var(--cds-tag-yellow-text)" },
  gray:   { background: "var(--cds-tag-gray-bg)",   color: "var(--cds-tag-gray-text)" },
};

export default function Badge({ variant = "gray", children, dot = false }: BadgeProps) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "2px 8px",
      fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 500,
      letterSpacing: "0.02em", whiteSpace: "nowrap",
      ...styles[variant],
    }}>
      {dot && (
        <span style={{
          width: 6, height: 6, borderRadius: "50%",
          background: "currentColor", flexShrink: 0,
        }} aria-hidden="true" />
      )}
      {children}
    </span>
  );
}

export function JiraStatusBadge({ status }: { status: JiraStatus }) {
  const map: Record<JiraStatus, BadgeVariant> = {
    "To Do": "gray", "In Progress": "blue", "In Review": "yellow",
    "Done": "green", "Cancelled": "red",
  };
  return <Badge variant={map[status]} dot>{status}</Badge>;
}

export function JiraPriorityBadge({ priority }: { priority: JiraPriority }) {
  const map: Record<JiraPriority, BadgeVariant> = {
    Highest: "red", High: "yellow", Medium: "blue", Low: "gray", Lowest: "gray",
  };
  return <Badge variant={map[priority]}>{priority}</Badge>;
}

export function JobStatusBadge({ status }: { status: JobStatus }) {
  const map: Record<JobStatus, BadgeVariant> = {
    idle: "gray", pending: "gray", running: "blue", completed: "green", failed: "red",
  };
  const label = status.charAt(0).toUpperCase() + status.slice(1);
  return <Badge variant={map[status]} dot>{label}</Badge>;
}

export function ExecutionResultBadge({ result }: { result: ExecutionResult }) {
  const map: Record<ExecutionResult, BadgeVariant> = {
    SUCCESS: "green", PARTIAL: "yellow", FAILED: "red", SKIPPED: "gray",
  };
  return <Badge variant={map[result]} dot>{result}</Badge>;
}
