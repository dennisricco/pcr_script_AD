/**
 * Rich mock data for Execution Log with per-query detail and error traces.
 */

export type QueryLogStatus = "success" | "failed" | "skipped";

export interface QueryExecutionDetail {
  order: number;
  description: string;
  sqlContent: string;
  status: QueryLogStatus;
  rowsAffected?: number;
  durationMs: number;
  startedAt: string;
  finishedAt: string;
  /** Full Oracle error including ORA code and stack — ADMIN only in production */
  errorDetail?: string;
  errorCode?: string;        // e.g., "ORA-00942"
}

export interface ExecutionLogDetail {
  id: string;
  pcrNumber: string;
  jiraKey: string;
  pcrTitle: string;
  environment: string;
  overallStatus: "SUCCESS" | "PARTIAL" | "FAILED" | "SKIPPED";
  executedBy: string;
  executedByRole: string;
  approvedBy?: string;
  approvalId?: string;
  startedAt: string;
  finishedAt: string;
  totalDurationMs: number;
  totalRowsAffected: number;
  oracleSessionId?: string;
  queries: QueryExecutionDetail[];
  /** Commit/rollback decision */
  dbOutcome: "COMMITTED" | "ROLLED_BACK" | "PARTIAL_COMMIT";
}

export const MOCK_EXECUTION_LOGS: ExecutionLogDetail[] = [
  {
    id: "exec-001",
    pcrNumber: "PCR-2026-004",
    jiraKey: "MAV-137500",
    pcrTitle: "Add index on JIRA_SYNC_LOG",
    environment: "PROD",
    overallStatus: "SUCCESS",
    executedBy: "d.riccoh",
    executedByRole: "APPROVER",
    approvedBy: "a.pratama",
    approvalId: "apr-004",
    startedAt: "2026-06-26T14:05:00.123Z",
    finishedAt: "2026-06-26T14:05:03.456Z",
    totalDurationMs: 3333,
    totalRowsAffected: 0,
    oracleSessionId: "SID-4421",
    dbOutcome: "COMMITTED",
    queries: [
      {
        order: 1,
        description: "Create composite index IDX_JIRA_SYNC_DATE_KEY",
        sqlContent: `CREATE INDEX IDX_JIRA_SYNC_DATE_KEY
ON JIRA_SYNC_LOG (SYNC_DATE, JIRA_KEY)
TABLESPACE TBS_IDX
PARALLEL 4;`,
        status: "success",
        rowsAffected: 0,
        durationMs: 2850,
        startedAt: "2026-06-26T14:05:00.200Z",
        finishedAt: "2026-06-26T14:05:03.050Z",
      },
    ],
  },
  {
    id: "exec-002",
    pcrNumber: "PCR-2026-005",
    jiraKey: "MAV-12261",
    pcrTitle: "Migrate Apps Script config to Oracle table",
    environment: "TEST_2",
    overallStatus: "FAILED",
    executedBy: "b.kurniawan",
    executedByRole: "OPERATOR",
    startedAt: "2026-06-26T09:00:00.000Z",
    finishedAt: "2026-06-26T09:00:00.891Z",
    totalDurationMs: 891,
    totalRowsAffected: 0,
    oracleSessionId: "SID-3318",
    dbOutcome: "ROLLED_BACK",
    queries: [
      {
        order: 1,
        description: "Create APPS_SCRIPT_CONFIG table",
        sqlContent: `CREATE TABLE APPS_SCRIPT_CONFIG (
  CONFIG_ID   NUMBER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  CONFIG_KEY  VARCHAR2(100) NOT NULL,
  CONFIG_VAL  VARCHAR2(500) NOT NULL,
  ACTIVE_FLAG CHAR(1) DEFAULT 'Y',
  CREATED_DATE DATE DEFAULT SYSDATE
);`,
        status: "failed",
        durationMs: 450,
        startedAt: "2026-06-26T09:00:00.100Z",
        finishedAt: "2026-06-26T09:00:00.550Z",
        errorCode: "ORA-00955",
        errorDetail: `ORA-00955: name is already used by an existing object
  at MAVERICK.APPS_SCRIPT_CONFIG
  Oracle Error Stack:
    ORA-06512: at "SYS.DBMS_SQL", line 1721
    ORA-06512: at line 1
  SQL Statement:
    CREATE TABLE APPS_SCRIPT_CONFIG (...)
  Session Info:
    User: MAV_APP_USER
    SID: 3318
    Serial#: 441
    Module: PCR_EXECUTION_ENGINE v2.1
  Action Required:
    Table APPS_SCRIPT_CONFIG already exists in schema MAV_LIFECYCLE.
    Coordinate with DB team to either DROP existing or use a different name.`,
      },
    ],
  },
  {
    id: "exec-003",
    pcrNumber: "PCR-2026-001",
    jiraKey: "MAV-12345",
    pcrTitle: "Update user role mapping table",
    environment: "TEST_3",
    overallStatus: "PARTIAL",
    executedBy: "d.riccoh",
    executedByRole: "APPROVER",
    approvedBy: "a.pratama",
    startedAt: "2026-06-25T10:00:00.000Z",
    finishedAt: "2026-06-25T10:00:02.140Z",
    totalDurationMs: 2140,
    totalRowsAffected: 2,
    oracleSessionId: "SID-2201",
    dbOutcome: "PARTIAL_COMMIT",
    queries: [
      {
        order: 1,
        description: "Insert new role codes",
        sqlContent: `INSERT INTO ROLE_MASTER (ROLE_CODE, ROLE_NAME, ACTIVE_FLAG, CREATED_DATE)
VALUES ('ADM_OPS', 'AD Operator', 'Y', SYSDATE),
       ('ADM_APR', 'AD Approver', 'Y', SYSDATE);`,
        status: "success",
        rowsAffected: 2,
        durationMs: 320,
        startedAt: "2026-06-25T10:00:00.100Z",
        finishedAt: "2026-06-25T10:00:00.420Z",
      },
      {
        order: 2,
        description: "Deactivate deprecated role codes",
        sqlContent: `UPDATE ROLE_MASTER
SET ACTIVE_FLAG = 'N', UPDATED_DATE = SYSDATE
WHERE ROLE_CODE IN ('OLD_OPS', 'OLD_MGR');`,
        status: "failed",
        durationMs: 1720,
        startedAt: "2026-06-25T10:00:00.420Z",
        finishedAt: "2026-06-25T10:00:02.140Z",
        errorCode: "ORA-01400",
        errorDetail: `ORA-01400: cannot insert NULL into ("MAV_APP"."ROLE_MASTER"."UPDATED_DATE")
  The column UPDATED_DATE has a NOT NULL constraint.
  The column was recently added with NOT NULL but existing script does not handle this.
  
  Resolution: Add DEFAULT SYSDATE to column OR ensure UPDATE sets the value explicitly.
  Current DDL: UPDATED_DATE DATE NOT NULL DEFAULT SYSDATE (added 2026-06-01)`,
      },
    ],
  },
  {
    id: "exec-004",
    pcrNumber: "PCR-2026-003",
    jiraKey: "MAV-12298",
    pcrTitle: "Backfill missing PCR audit records",
    environment: "PRE_PROD",
    overallStatus: "SUCCESS",
    executedBy: "a.pratama",
    executedByRole: "APPROVER",
    approvedBy: "d.riccoh",
    startedAt: "2026-06-22T16:40:00.000Z",
    finishedAt: "2026-06-22T16:40:04.555Z",
    totalDurationMs: 4555,
    totalRowsAffected: 1847,
    oracleSessionId: "SID-1109",
    dbOutcome: "COMMITTED",
    queries: [
      {
        order: 1,
        description: "Backfill CREATED_DATE from LEGACY_AUDIT",
        sqlContent: `UPDATE PCR_AUDIT_LOG a
SET a.CREATED_DATE = (
  SELECT l.EVENT_TS FROM LEGACY_AUDIT l WHERE l.PCR_ID = a.PCR_ID
)
WHERE a.CREATED_DATE IS NULL;`,
        status: "success",
        rowsAffected: 1847,
        durationMs: 4555,
        startedAt: "2026-06-22T16:40:00.000Z",
        finishedAt: "2026-06-22T16:40:04.555Z",
      },
    ],
  },
];
