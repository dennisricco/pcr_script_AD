/**
 * Mock approval data with richer scenarios for tab separation.
 */

import type { ApprovalRequest } from "@/types/approval.types";

export const MOCK_APPROVALS: ApprovalRequest[] = [
  {
    id: "apr-001",
    previewId: "prev-001",
    ticketKeys: ["MAV-137687"],
    status: "PENDING",
    priority: "HIGH",
    requestedBy: "u-goldy",
    requestedByName: "Goldy Widiyanto",
    requestedAt: "2026-06-26T13:45:00Z",
    operatorNote: "PCR untuk update LIFESTYLE_PARTNER_MENU, sudah ditest di TEST_1. Mohon approve untuk lanjut ke PRE-PROD.",
    expiresAt: "2026-06-27T13:45:00Z",
    scriptHash: "sha256-abc123",
  },
  {
    id: "apr-002",
    previewId: "prev-002",
    ticketKeys: ["MAV-12312"],
    status: "PENDING",
    priority: "CRITICAL",
    requestedBy: "u-santoso",
    requestedByName: "M. Santoso",
    requestedAt: "2026-06-26T10:00:00Z",
    operatorNote: "URGENT: Partition table sudah penuh, harus segera di-add sebelum EOD untuk menghindari error produksi.",
    expiresAt: "2026-06-26T22:00:00Z",
    scriptHash: "sha256-def456",
  },
  {
    id: "apr-003",
    previewId: "prev-003",
    ticketKeys: ["MAV-12298"],
    status: "PENDING",
    priority: "NORMAL",
    requestedBy: "u-pratama",
    requestedByName: "Andi Pratama",
    requestedAt: "2026-06-25T14:00:00Z",
    operatorNote: "Backfill data audit yang missing dari legacy migration. Sudah verifikasi di semua test environment.",
    expiresAt: "2026-06-28T14:00:00Z",
    scriptHash: "sha256-ghi789",
  },
  {
    id: "apr-004",
    previewId: "prev-004",
    ticketKeys: ["MAV-137500"],
    status: "APPROVED",
    priority: "NORMAL",
    requestedBy: "u-budi",
    requestedByName: "Budi Kurniawan",
    requestedAt: "2026-06-24T09:00:00Z",
    reviewedBy: "u-approver",
    reviewedByName: "Andi Pratama",
    reviewedAt: "2026-06-24T11:30:00Z",
    reviewNote: "Script sudah sesuai dengan requirement. Index tidak berdampak pada existing data. Approved.",
    operatorNote: "Performance fix untuk query JIRA sync yang lambat.",
    expiresAt: "2026-06-27T09:00:00Z",
    scriptHash: "sha256-jkl012",
  },
  {
    id: "apr-005",
    previewId: "prev-005",
    ticketKeys: ["MAV-12261"],
    status: "REJECTED",
    priority: "HIGH",
    requestedBy: "u-budi",
    requestedByName: "Budi Kurniawan",
    requestedAt: "2026-06-22T13:00:00Z",
    reviewedBy: "u-approver",
    reviewedByName: "Andi Pratama",
    reviewedAt: "2026-06-22T16:00:00Z",
    reviewNote: "Nama tabel APPS_SCRIPT_CONFIG konflik dengan tabel yang sudah ada di schema lain. Perlu rename dan koordinasi dengan tim DB.",
    operatorNote: "Migrasi config Apps Script ke DB.",
    expiresAt: "2026-06-25T13:00:00Z",
    scriptHash: "sha256-mno345",
  },
  {
    id: "apr-006",
    previewId: "prev-006",
    ticketKeys: ["MAV-12345"],
    status: "PENDING",
    priority: "LOW",
    requestedBy: "u-goldy",
    requestedByName: "Goldy Widiyanto",
    requestedAt: "2026-06-26T08:00:00Z",
    operatorNote: "Update role mapping untuk sistem baru. Low priority, bisa diproses kapan saja.",
    expiresAt: "2026-06-30T08:00:00Z",
    scriptHash: "sha256-pqr678",
  },
];

/** Current user ID — in production this comes from session */
export const CURRENT_USER_ID = "u-goldy";
export const CURRENT_USER_ROLE = "APPROVER"; // "OPERATOR" | "APPROVER" | "ADMIN"

/** Pending count for sidebar badge */
export const PENDING_COUNT = MOCK_APPROVALS.filter(
  (a) => a.status === "PENDING"
).length;
