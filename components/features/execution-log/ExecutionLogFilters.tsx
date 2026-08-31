"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { ExecutionResult } from "@/types/execution.types";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";

const RESULT_OPTIONS = [
  { value: "",        label: "All Results" },
  { value: "SUCCESS", label: "Success" },
  { value: "PARTIAL", label: "Partial" },
  { value: "FAILED",  label: "Failed" },
  { value: "SKIPPED", label: "Skipped" },
];

const inputStyle: React.CSSProperties = {
  height: 32,
  padding: "0 12px",
  background: "var(--cds-layer-01)",
  border: "none",
  borderBottom: "1px solid var(--cds-border-strong)",
  color: "var(--cds-text-primary)",
  fontFamily: "var(--font-sans)",
  fontSize: 13,
  outline: "none",
  cursor: "text",
};

export default function ExecutionLogFilters() {
  const router       = useRouter();
  const searchParams = useSearchParams();

  const [result, setResult] = useState(searchParams.get("result") ?? "");

  function setParam(key: string, val: string) {
    const params = new URLSearchParams(searchParams.toString());
    val ? params.set(key, val) : params.delete(key);
    params.set("page", "1");
    router.push(`?${params.toString()}`);
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
      {/* Ticket key */}
      <input
        type="search"
        placeholder="Ticket key…"
        defaultValue={searchParams.get("ticketKey") ?? ""}
        onChange={(e) => setParam("ticketKey", e.target.value)}
        aria-label="Filter by ticket key"
        style={{ ...inputStyle, width: 160 }}
      />

      {/* Result */}
      <Select
        options={RESULT_OPTIONS}
        value={result}
        ariaLabel="Filter by result"
        width={150}
        onChange={(val) => {
          setResult(val);
          setParam("result", val);
        }}
      />

      {/* Date from */}
      <input
        type="date"
        aria-label="From date"
        defaultValue={searchParams.get("dateFrom") ?? ""}
        onChange={(e) => setParam("dateFrom", e.target.value)}
        style={{ ...inputStyle, width: 148, cursor: "pointer" }}
      />
      <span style={{
        padding: "0 6px",
        fontSize: 11,
        fontFamily: "var(--font-mono)",
        color: "var(--cds-text-placeholder)",
        background: "var(--cds-layer-01)",
        height: 32,
        display: "flex",
        alignItems: "center",
        borderBottom: "1px solid var(--cds-border-strong)",
      }}>
        →
      </span>
      {/* Date to */}
      <input
        type="date"
        aria-label="To date"
        defaultValue={searchParams.get("dateTo") ?? ""}
        onChange={(e) => setParam("dateTo", e.target.value)}
        style={{ ...inputStyle, width: 148, cursor: "pointer" }}
      />

      {/* Refresh */}
      <Button
        variant="secondary"
        size="sm"
        onClick={() => router.refresh()}
        aria-label="Refresh"
        style={{ marginLeft: 8 }}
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
