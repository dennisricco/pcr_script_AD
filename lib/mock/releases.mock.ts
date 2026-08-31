/**
 * Mock data for Release grouping feature.
 * BE derives release from JIRA labels (e.g. "R6.0").
 * FE displays grouped PCRs and bulk-run per release.
 */

import type { PcrRelease, PcrReleaseGroup, BulkRunProgress } from "@/types/pcr.types";
import { MOCK_PCRS } from "@/lib/mock/pcr.mock";

export const MOCK_RELEASES: PcrRelease[] = [
  {
    id:          "rel-r60",
    releaseTag:  "R6.0",
    description: "Major release — WONDRX Lifestyle & Payment Gateway overhaul",
    pcrCount:    3,
    doneCount:   1,
    targetDate:  "2026-07-15T00:00:00Z",
    createdAt:   "2026-06-01T08:00:00Z",
  },
  {
    id:          "rel-r53",
    releaseTag:  "R5.3",
    description: "Patch release — Audit backfill & index optimisations",
    pcrCount:    2,
    doneCount:   2,
    targetDate:  "2026-06-30T00:00:00Z",
    createdAt:   "2026-05-15T08:00:00Z",
  },
  {
    id:          "rel-unassigned",
    releaseTag:  "Unassigned",
    description: "PCRs not yet assigned to a release",
    pcrCount:    0,
    doneCount:   0,
    createdAt:   "2026-01-01T00:00:00Z",
  },
];

/** Assign mock PCRs to releases */
export const MOCK_RELEASE_GROUPS: PcrReleaseGroup[] = [
  {
    release: MOCK_RELEASES[0], // R6.0
    pcrs: MOCK_PCRS.filter((p) =>
      ["pcr-001", "pcr-002", "pcr-006"].includes(p.id)
    ).map((p) => ({ ...p, releaseId: "rel-r60", releaseTag: "R6.0" })),
  },
  {
    release: MOCK_RELEASES[1], // R5.3
    pcrs: MOCK_PCRS.filter((p) =>
      ["pcr-003", "pcr-004"].includes(p.id)
    ).map((p) => ({ ...p, releaseId: "rel-r53", releaseTag: "R5.3" })),
  },
  {
    release: MOCK_RELEASES[2], // Unassigned
    pcrs: MOCK_PCRS.filter((p) =>
      ["pcr-005"].includes(p.id)
    ),
  },
];

/** Mock bulk run progress — simulates a running release batch */
export const MOCK_BULK_PROGRESS: BulkRunProgress = {
  releaseId:       "rel-r60",
  releaseTag:      "R6.0",
  environment:     "TEST_1",
  totalPcrs:       3,
  completedPcrs:   1,
  failedPcrs:      0,
  currentPcrId:    "pcr-002",
  currentPcrTitle: "Fix transaction log partition",
  status:          "running",
  startedAt:       new Date(Date.now() - 45000).toISOString(),
};
