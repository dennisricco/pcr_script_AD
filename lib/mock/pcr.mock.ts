/**
 * Mock PCR data — uses independent per-environment done/not-done model.
 * Environments are NOT sequential. User marks each one independently.
 */

import type { PcrRecord, PcrEnvironment, PcrEnvRecord } from "@/types/pcr.types";

function envMap(
  doneKeys: PcrEnvironment[],
  extras: Partial<Record<PcrEnvironment, Partial<PcrEnvRecord>>> = {}
): Record<PcrEnvironment, PcrEnvRecord> {
  const all: PcrEnvironment[] = ["TEST_1", "TEST_2", "TEST_3", "PRE_PROD", "PROD"];
  return Object.fromEntries(
    all.map((env) => [
      env,
      {
        done: doneKeys.includes(env),
        executedAt: doneKeys.includes(env) ? "2026-06-20T10:00:00Z" : undefined,
        executedBy: doneKeys.includes(env) ? "d.riccoh" : undefined,
        ...extras[env],
      },
    ])
  ) as Record<PcrEnvironment, PcrEnvRecord>;
}

export const MOCK_PCRS: PcrRecord[] = [
  {
    id: "pcr-001",
    pcrNumber: "PCR-2026-001",
    title: "Update user role mapping table",
    description: "Adds new role codes for the AD automation system and removes deprecated entries.",
    jiraTicketKey: "MAV-12345",
    releaseId: "rel-r60",
    releaseTag: "R6.0",
    status: "in_progress",
    createdBy: "d.riccoh",
    createdAt: "2026-06-10T08:00:00Z",
    updatedAt: "2026-06-20T14:30:00Z",
    targetProdDate: "2026-06-30T00:00:00Z",
    // Test 1, Test 2, Test 3 done — Pre-Prod & Prod belum
    environments: envMap(["TEST_1", "TEST_2", "TEST_3"], {
      TEST_1: { executedBy: "d.riccoh",  executedAt: "2026-06-12T09:00:00Z" },
      TEST_2: { executedBy: "m.santoso", executedAt: "2026-06-15T11:00:00Z" },
      TEST_3: { executedBy: "d.riccoh",  executedAt: "2026-06-18T14:00:00Z" },
    }),
    queries: [
      {
        id: "q-001-1", order: 1,
        description: "Insert new role codes",
        queryType: "sql" as const,
        sqlContent: `INSERT INTO ROLE_MASTER (ROLE_CODE, ROLE_NAME, ACTIVE_FLAG, CREATED_DATE)
VALUES ('ADM_OPS', 'AD Operator', 'Y', SYSDATE),
       ('ADM_APR', 'AD Approver', 'Y', SYSDATE);`,
        createdAt: "2026-06-10T08:00:00Z",
      },
      {
        id: "q-001-2", order: 2,
        description: "Deactivate deprecated role codes",
        queryType: "sql" as const,
        sqlContent: `UPDATE ROLE_MASTER
SET ACTIVE_FLAG = 'N', UPDATED_DATE = SYSDATE
WHERE ROLE_CODE IN ('OLD_OPS', 'OLD_MGR');`,
        createdAt: "2026-06-10T08:01:00Z",
      },
    ],
  },
  {
    id: "pcr-002",
    pcrNumber: "PCR-2026-002",
    title: "Fix transaction log partition",
    description: "Adds missing Q3 2026 partition on the TRANSACTION_LOG table.",
    jiraTicketKey: "MAV-12312",
    releaseId: "rel-r60",
    releaseTag: "R6.0",
    status: "draft",
    createdBy: "m.santoso",
    createdAt: "2026-06-18T09:15:00Z",
    updatedAt: "2026-06-18T09:15:00Z",
    // Tidak ada environment yang done
    environments: envMap([]),
    queries: [
      {
        id: "q-002-1", order: 1,
        description: "Add Q3 2026 partition to TRANSACTION_LOG",
        queryType: "sql" as const,
        sqlContent: `ALTER TABLE TRANSACTION_LOG
ADD PARTITION P_2026Q3
VALUES LESS THAN (TO_DATE('2026-10-01', 'YYYY-MM-DD'))
TABLESPACE TBS_LOG;`,
        createdAt: "2026-06-18T09:15:00Z",
      },
    ],
  },
  {
    id: "pcr-003",
    pcrNumber: "PCR-2026-003",
    title: "Backfill missing PCR audit records",
    description: "One-time data fix to populate NULL audit timestamps from legacy migration.",
    jiraTicketKey: "MAV-12298",
    releaseId: "rel-r53",
    releaseTag: "R5.3",
    status: "in_progress",
    createdBy: "a.pratama",
    createdAt: "2026-06-05T10:00:00Z",
    updatedAt: "2026-06-22T16:45:00Z",
    targetProdDate: "2026-06-28T00:00:00Z",
    // Semua done kecuali Pre-Prod — persis skenario yang diminta
    environments: envMap(["TEST_1", "TEST_2", "TEST_3", "PROD"], {
      PROD: { notes: "Deployed to PROD ahead of Pre-Prod for emergency fix." },
    }),
    queries: [
      {
        id: "q-003-1", order: 1,
        description: "Backfill CREATED_DATE from LEGACY_AUDIT",
        queryType: "sql" as const,
        sqlContent: `UPDATE PCR_AUDIT_LOG a
SET a.CREATED_DATE = (
  SELECT l.EVENT_TS FROM LEGACY_AUDIT l WHERE l.PCR_ID = a.PCR_ID
)
WHERE a.CREATED_DATE IS NULL;`,
        createdAt: "2026-06-05T10:00:00Z",
      },
    ],
  },
  {
    id: "pcr-004",
    pcrNumber: "PCR-2026-004",
    title: "Add index on JIRA_SYNC_LOG",
    description: "Performance fix — composite index to speed up JIRA sync queries.",
    releaseId: "rel-r53",
    releaseTag: "R5.3",
    status: "completed",
    createdBy: "d.riccoh",
    createdAt: "2026-06-01T11:00:00Z",
    updatedAt: "2026-06-25T11:00:00Z",
    // Semua 5 environment done
    environments: envMap(["TEST_1", "TEST_2", "TEST_3", "PRE_PROD", "PROD"]),
    queries: [
      {
        id: "q-004-1", order: 1,
        description: "Create composite index IDX_JIRA_SYNC_DATE_KEY",
        queryType: "sql" as const,
        sqlContent: `CREATE INDEX IDX_JIRA_SYNC_DATE_KEY
ON JIRA_SYNC_LOG (SYNC_DATE, JIRA_KEY)
TABLESPACE TBS_IDX;`,
        createdAt: "2026-06-01T11:00:00Z",
      },
    ],
  },
  {
    id: "pcr-005",
    pcrNumber: "PCR-2026-005",
    title: "Migrate Apps Script config to Oracle table",
    description: "Moves hard-coded Apps Script sheet IDs into a configurable DB table.",
    jiraTicketKey: "MAV-12261",
    releaseId: "rel-r60",
    releaseTag: "R6.0",
    status: "in_progress",
    createdBy: "b.kurniawan",
    createdAt: "2026-06-12T13:00:00Z",
    updatedAt: "2026-06-19T09:00:00Z",
    // Hanya Test 1 yang done
    environments: envMap(["TEST_1"]),
    queries: [
      {
        id: "q-005-1", order: 1,
        description: "Create APPS_SCRIPT_CONFIG table",
        queryType: "sql" as const,
        sqlContent: `CREATE TABLE APPS_SCRIPT_CONFIG (
  CONFIG_ID   NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  CONFIG_KEY  VARCHAR2(100) NOT NULL,
  CONFIG_VAL  VARCHAR2(500) NOT NULL,
  ACTIVE_FLAG CHAR(1) DEFAULT 'Y',
  CREATED_DATE DATE DEFAULT SYSDATE
);`,
        createdAt: "2026-06-12T13:00:00Z",
      },
    ],
  },
];
