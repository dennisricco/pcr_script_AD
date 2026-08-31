/**
 * Mock data for PCR Execution page.
 * PCRs that are eligible for execution = status in_progress or approved,
 * and have at least one environment not yet done.
 */

import type { PcrRecord } from "@/types/pcr.types";
import { MOCK_PCRS } from "@/lib/mock/pcr.mock";

/** Only PCRs that can still be executed (not completed). */
export const EXECUTABLE_PCRS: PcrRecord[] = MOCK_PCRS.filter(
  (p) => p.status !== "completed"
);

export interface ExecutionRun {
  id: string;
  pcrId: string;
  pcrNumber: string;
  jiraKey: string;
  environment: string;
  status: "queued" | "running" | "success" | "failed";
  startedAt: string;
  finishedAt?: string;
  rowsAffected?: number;
  errorMessage?: string;
  executedBy: string;
  queries: {
    order: number;
    description: string;
    status: "pending" | "running" | "success" | "failed";
    rowsAffected?: number;
    durationMs?: number;
    error?: string;
  }[];
}

export const MOCK_RECENT_RUNS: ExecutionRun[] = [
  {
    id: "run-001",
    pcrId: "pcr-004",
    pcrNumber: "PCR-2026-004",
    jiraKey: "MAV-137500",
    environment: "PROD",
    status: "success",
    startedAt: "2026-06-26T14:05:00Z",
    finishedAt: "2026-06-26T14:05:03Z",
    rowsAffected: 1,
    executedBy: "d.riccoh",
    queries: [
      { order: 1, description: "Create index IDX_JIRA_SYNC_DATE_KEY", status: "success", rowsAffected: 0, durationMs: 2850 },
    ],
  },
  {
    id: "run-002",
    pcrId: "pcr-005",
    pcrNumber: "PCR-2026-005",
    jiraKey: "MAV-12261",
    environment: "TEST_2",
    status: "failed",
    startedAt: "2026-06-26T09:00:00Z",
    finishedAt: "2026-06-26T09:00:01Z",
    executedBy: "b.kurniawan",
    queries: [
      { order: 1, description: "Create APPS_SCRIPT_CONFIG table", status: "failed", durationMs: 450, error: "ORA-00955: name is already used by an existing object" },
    ],
  },
];
