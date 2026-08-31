/**
 * Mock data for Dashboard Command Center.
 * Replace with real API calls when backend is ready:
 *   GET /api/dashboard/summary
 *   GET /api/dashboard/urgent
 *   GET /api/audit?limit=5
 */

import type { AuditEvent } from "@/types/audit.types";

export interface DashboardSummary {
  totalActive: number;
  pendingApproval: number;
  prodToday: number;
  overdue: number;
  completedThisMonth: number;
  /** Percentage change vs last month */
  totalActiveDelta: number;
}

export interface UrgentPcr {
  id: string;
  pcrNumber: string;
  jiraKey: string;
  title: string;
  urgencyReason: "approved_not_prod" | "pending_too_long" | "overdue";
  daysSince: number;
  assignee: string;
  envsCompleted: number;
  envsTotal: number;
}

export const MOCK_SUMMARY: DashboardSummary = {
  totalActive:          12,
  pendingApproval:       3,
  prodToday:             2,
  overdue:               1,
  completedThisMonth:    8,
  totalActiveDelta:     +4,
};

export const MOCK_URGENT_PCRS: UrgentPcr[] = [
  {
    id: "pcr-003",
    pcrNumber: "PCR-2026-003",
    jiraKey: "MAV-12298",
    title: "Backfill missing PCR audit records",
    urgencyReason: "approved_not_prod",
    daysSince: 4,
    assignee: "a.pratama",
    envsCompleted: 4,
    envsTotal: 5,
  },
  {
    id: "pcr-006",
    pcrNumber: "PCR-2026-006",
    jiraKey: "MAV-137687",
    title: "[PREPROD & PROD] MAV_LIFESTYLE.LIFESTYLE_PARTNER_MENU",
    urgencyReason: "pending_too_long",
    daysSince: 7,
    assignee: "goldy.widiyanto",
    envsCompleted: 0,
    envsTotal: 5,
  },
  {
    id: "pcr-002",
    pcrNumber: "PCR-2026-002",
    jiraKey: "MAV-12312",
    title: "Fix transaction log partition",
    urgencyReason: "overdue",
    daysSince: 2,
    assignee: "m.santoso",
    envsCompleted: 0,
    envsTotal: 5,
  },
];

export const MOCK_RECENT_ACTIVITY: AuditEvent[] = [
  {
    id: "evt-001",
    action: "APPROVAL_APPROVED",
    outcome: "SUCCESS",
    actor: { userId: "u-002", displayName: "Andi Pratama", role: "APPROVER" },
    timestamp: "2026-06-26T15:30:00Z",
    resourceType: "approval",
    resourceId: "PCR-2026-003",
    description: "Approved PCR-2026-003 for PROD execution",
    correlationId: "corr-abc123",
  },
  {
    id: "evt-002",
    action: "PIPELINE_EXECUTION_COMPLETED",
    outcome: "SUCCESS",
    actor: { userId: "u-003", displayName: "Budi Kurniawan", role: "APPROVER" },
    timestamp: "2026-06-26T14:10:00Z",
    resourceType: "execution",
    resourceId: "PCR-2026-004",
    description: "PCR-2026-004 committed to Oracle DB — 1 row affected",
    metadata: { rowsAffected: 1, environment: "PROD" },
  },
  {
    id: "evt-003",
    action: "APPROVAL_SUBMITTED",
    outcome: "INFO",
    actor: { userId: "u-001", displayName: "Goldy Widiyanto", role: "OPERATOR" },
    timestamp: "2026-06-26T13:45:00Z",
    resourceType: "approval",
    resourceId: "PCR-2026-006",
    description: "Submitted PCR-2026-006 for approval — priority HIGH",
  },
  {
    id: "evt-004",
    action: "TICKET_SELECTED",
    outcome: "INFO",
    actor: { userId: "u-001", displayName: "Goldy Widiyanto", role: "OPERATOR" },
    timestamp: "2026-06-26T11:20:00Z",
    resourceType: "ticket",
    resourceId: "MAV-137687",
    description: "Added MAV-137687 as new PCR (PCR-2026-006)",
  },
  {
    id: "evt-005",
    action: "PIPELINE_EXECUTION_FAILED",
    outcome: "FAILURE",
    actor: { userId: "u-004", displayName: "Cindi Widarini", role: "APPROVER" },
    timestamp: "2026-06-26T09:05:00Z",
    resourceType: "execution",
    resourceId: "PCR-2026-005",
    description: "PCR-2026-005 execution failed at TEST_2 — ORA-00942: table or view does not exist",
    metadata: { environment: "TEST_2", errorCode: "ORA-00942" },
  },
];

/** Per-environment PCR count for the mini chart */
export const MOCK_ENV_DISTRIBUTION = [
  { env: "Test 1",     done: 9,  total: 12 },
  { env: "Test 2",     done: 7,  total: 12 },
  { env: "Test 3",     done: 6,  total: 12 },
  { env: "Pre-Prod",   done: 4,  total: 12 },
  { env: "Production", done: 3,  total: 12 },
];
