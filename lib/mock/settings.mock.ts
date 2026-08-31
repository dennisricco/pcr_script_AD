/**
 * Mock data for Settings / User Management page.
 */

import type { SessionUser, UserRole } from "@/types/auth.types";

export interface AppUser extends SessionUser {
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
  department?: string;
}

export const MOCK_USERS: AppUser[] = [
  {
    id: "u-goldy",
    displayName: "Goldy Widiyanto",
    email: "goldy.widiyanto@ad.internal",
    role: "OPERATOR",
    isActive: true,
    createdAt: "2026-01-15T08:00:00Z",
    lastLoginAt: "2026-06-26T16:24:00Z",
    department: "IT Development",
  },
  {
    id: "u-santoso",
    displayName: "M. Santoso",
    email: "m.santoso@ad.internal",
    role: "OPERATOR",
    isActive: true,
    createdAt: "2026-02-01T08:00:00Z",
    lastLoginAt: "2026-06-25T11:00:00Z",
    department: "IT Development",
  },
  {
    id: "u-pratama",
    displayName: "Andi Pratama",
    email: "a.pratama@ad.internal",
    role: "APPROVER",
    isActive: true,
    createdAt: "2026-01-10T08:00:00Z",
    lastLoginAt: "2026-06-26T15:30:00Z",
    department: "IT Architecture",
  },
  {
    id: "u-budi",
    displayName: "Budi Kurniawan",
    email: "b.kurniawan@ad.internal",
    role: "OPERATOR",
    isActive: true,
    createdAt: "2026-03-05T08:00:00Z",
    lastLoginAt: "2026-06-26T09:00:00Z",
    department: "IT Operations",
  },
  {
    id: "u-cindi",
    displayName: "Cindi Widarini",
    email: "cindi.widarini@ad.internal",
    role: "APPROVER",
    isActive: true,
    createdAt: "2026-01-20T08:00:00Z",
    lastLoginAt: "2026-06-24T14:00:00Z",
    department: "IT Architecture",
  },
  {
    id: "u-admin",
    displayName: "System Admin",
    email: "pcrad-admin@ad.internal",
    role: "ADMIN",
    isActive: true,
    createdAt: "2026-01-01T00:00:00Z",
    lastLoginAt: "2026-06-26T08:00:00Z",
    department: "IT Infrastructure",
  },
  {
    id: "u-inactive",
    displayName: "Reza Firmansyah",
    email: "reza.firmansyah@ad.internal",
    role: "VIEWER",
    isActive: false,
    createdAt: "2026-04-01T08:00:00Z",
    lastLoginAt: "2026-05-10T10:00:00Z",
    department: "IT Development",
  },
];

export interface AppConfig {
  jiraBaseUrl: string;
  jiraProject: string;
  apiBaseUrl: string;
  approvalExpiryHours: number;
  maxQueriesPerPcr: number;
  requireApprovalForProd: boolean;
}

export const MOCK_CONFIG: AppConfig = {
  jiraBaseUrl:          "https://jira.ad.internal",
  jiraProject:          "MAV",
  apiBaseUrl:           "http://localhost:8080/api",
  approvalExpiryHours:  48,
  maxQueriesPerPcr:     20,
  requireApprovalForProd: true,
};
