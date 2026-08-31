"use client";

/**
 * AuditFilters — filter bar for the global audit log page.
 * Supports filtering by action, outcome, actor, resource, and date range.
 */

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { AuditAction, AuditOutcome } from "@/types/audit.types";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";

const ACTION_OPTIONS = [
  { value: "",                           label: "All Actions" },
  { value: "TICKET_SELECTED",            label: "Ticket Selected" },
  { value: "SCRIPT_PREVIEW_GENERATED",   label: "Script Generated" },
  { value: "SCRIPT_PREVIEW_REVIEWED",    label: "Script Reviewed" },
  { value: "APPROVAL_SUBMITTED",         label: "Approval Submitted" },
  { value: "APPROVAL_APPROVED",          label: "Approval Approved" },
  { value: "APPROVAL_REJECTED",          label: "Approval Rejected" },
  { value: "PIPELINE_EXECUTION_STARTED", label: "Execution Started" },
  { value: "PIPELINE_EXECUTION_COMPLETED","label": "Execution Completed" },
  { value: "PIPELINE_EXECUTION_FAILED",  label: "Execution Failed" },
  { value: "AUTH_LOGIN",                 label: "Login" },
  { value: "SYSTEM_ERROR",              label: "System Error" },
];

const OUTCOME_OPTIONS = [
  { value: "",          label: "All Outcomes" },
  { value: "SUCCESS",   label: "Success" },
  { value: "FAILURE",   label: "Failure" },
  { value: "WARNING",   label: "Warning" },
  { value: "INFO",      label: "Info" },
];

const inputStyle: React.CSSProperties = {
  height: 32, padding: "0 12px",
  background: "var(--cds-layer-01)",
  border: "none", borderBottom: "1px solid var(--cds-border-strong)",
  color: "var(--cds-text-primary)",
  fontFamily: "var(--font-sans)", fontSize: 13, outline: "none",
};

export default function AuditFilters() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const [action,  setAction]  = useState(searchParams.get("action")  ?? "");
  const [outcome, setOutcome] = useState(searchParams.get("outcome") ?? "");

  function setParam(key: string, val: string) {
    const params = new URLSearchParams(searchParams.toString());
    val ? params.set(key, val) : params.delete(key);
    params.set("page", "1");
    router.push(`?${params.toString()}`);
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
      {/* Resource ID / ticket key */}
      <input
        type="search"
        placeholder="Resource ID or ticket…"
        defaultValue={searchParams.get("resourceId") ?? ""}
        onChange={(e) => setParam("resourceId", e.target.value)}
        aria-label="Filter by resource ID"
        style={{ ...inputStyle, width: 200, cursor: "text" }}
      />

      {/* Actor */}
      <input
        type="search"
        placeholder="Actor ID…"
        defaultValue={searchParams.get("actorId") ?? ""}
        onChange={(e) => setParam("actorId", e.target.value)}
        aria-label="Filter by actor"
        style={{ ...inputStyle, width: 140, cursor: "text" }}
      />

      {/* Action */}
      <Select
        options={ACTION_OPTIONS}
        value={action}
        ariaLabel="Filter by action"
        width={200}
        onChange={(val) => { setAction(val); setParam("action", val); }}
      />

      {/* Outcome */}
      <Select
        options={OUTCOME_OPTIONS}
        value={outcome}
        ariaLabel="Filter by outcome"
        width={150}
        onChange={(val) => { setOutcome(val); setParam("outcome", val); }}
      />

      {/* Date from/to */}
      <input
        type="date"
        aria-label="From date"
        defaultValue={searchParams.get("dateFrom") ?? ""}
        onChange={(e) => setParam("dateFrom", e.target.value)}
        style={{ ...inputStyle, cursor: "pointer", width: 148 }}
      />
      <span style={{
        padding: "0 6px", fontSize: 11, fontFamily: "var(--font-mono)",
        color: "var(--cds-text-placeholder)", background: "var(--cds-layer-01)",
        height: 32, display: "flex", alignItems: "center",
        borderBottom: "1px solid var(--cds-border-strong)",
      }}>→</span>
      <input
        type="date"
        aria-label="To date"
        defaultValue={searchParams.get("dateTo") ?? ""}
        onChange={(e) => setParam("dateTo", e.target.value)}
        style={{ ...inputStyle, cursor: "pointer", width: 148 }}
      />

      {/* Refresh */}
      <Button
        variant="secondary" size="sm"
        onClick={() => router.refresh()}
        style={{ marginLeft: 8 }}
        aria-label="Refresh audit log"
        leftIcon={
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"
            strokeWidth={1.5} stroke="currentColor" style={{ width: 13, height: 13 }} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
          </svg>
        }
      >
        Refresh
      </Button>
    </div>
  );
}
