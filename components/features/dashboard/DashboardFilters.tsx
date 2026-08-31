"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { JiraPriority, JiraStatus } from "@/types/jira.types";
import Select from "@/components/ui/Select";

const STATUS_OPTIONS = [
  { value: "",            label: "All Statuses" },
  { value: "To Do",       label: "To Do" },
  { value: "In Progress", label: "In Progress" },
  { value: "In Review",   label: "In Review" },
  { value: "Done",        label: "Done" },
  { value: "Cancelled",   label: "Cancelled" },
];

const PRIORITY_OPTIONS = [
  { value: "",        label: "All Priorities" },
  { value: "Highest", label: "Highest" },
  { value: "High",    label: "High" },
  { value: "Medium",  label: "Medium" },
  { value: "Low",     label: "Low" },
  { value: "Lowest",  label: "Lowest" },
];

export default function DashboardFilters() {
  const router       = useRouter();
  const searchParams = useSearchParams();

  const [status,   setStatus]   = useState(searchParams.get("status")   ?? "");
  const [priority, setPriority] = useState(searchParams.get("priority") ?? "");

  function setParam(key: string, val: string) {
    const params = new URLSearchParams(searchParams.toString());
    val ? params.set(key, val) : params.delete(key);
    params.set("page", "1");
    router.push(`?${params.toString()}`);
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
      {/* Search */}
      <input
        type="search"
        placeholder="Search tickets…"
        defaultValue={searchParams.get("search") ?? ""}
        onChange={(e) => setParam("search", e.target.value)}
        aria-label="Search JIRA tickets"
        style={{
          height: 32,
          padding: "0 12px",
          width: 200,
          background: "var(--cds-layer-01)",
          border: "none",
          borderBottom: "1px solid var(--cds-border-strong)",
          color: "var(--cds-text-primary)",
          fontFamily: "var(--font-sans)",
          fontSize: 13,
          outline: "none",
        }}
      />

      {/* Status */}
      <Select
        options={STATUS_OPTIONS}
        value={status}
        ariaLabel="Filter by status"
        width={150}
        onChange={(val) => {
          setStatus(val);
          setParam("status", val);
        }}
      />

      {/* Priority */}
      <Select
        options={PRIORITY_OPTIONS}
        value={priority}
        ariaLabel="Filter by priority"
        width={150}
        onChange={(val) => {
          setPriority(val);
          setParam("priority", val);
        }}
      />
    </div>
  );
}
