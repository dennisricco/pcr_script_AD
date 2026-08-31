"use client";

import { useState } from "react";
import RunbookReleases from "./RunbookReleases";
import RunbookSquads from "./RunbookSquads";
import RunbookSequence from "./RunbookSequence";

export default function RunbookPanel() {
  const [activeTab, setActiveTab] = useState<"releases" | "squads" | "sequence">("releases");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid var(--cds-border-subtle)" }}>
        <button
          onClick={() => setActiveTab("releases")}
          style={{
            padding: "12px 24px",
            fontFamily: "var(--font-sans)", fontSize: 14, fontWeight: activeTab === "releases" ? 600 : 400,
            background: "none", border: "none",
            color: activeTab === "releases" ? "var(--cds-text-primary)" : "var(--cds-text-secondary)",
            borderBottom: activeTab === "releases" ? "2px solid var(--cds-interactive)" : "2px solid transparent",
            cursor: "pointer",
            transition: "all var(--tr-fast)",
          }}
        >
          Releases Management
        </button>
        <button
          onClick={() => setActiveTab("squads")}
          style={{
            padding: "12px 24px",
            fontFamily: "var(--font-sans)", fontSize: 14, fontWeight: activeTab === "squads" ? 600 : 400,
            background: "none", border: "none",
            color: activeTab === "squads" ? "var(--cds-text-primary)" : "var(--cds-text-secondary)",
            borderBottom: activeTab === "squads" ? "2px solid var(--cds-interactive)" : "2px solid transparent",
            cursor: "pointer",
            transition: "all var(--tr-fast)",
          }}
        >
          Squads Management
        </button>
        <button
          onClick={() => setActiveTab("sequence")}
          style={{
            padding: "12px 24px",
            fontFamily: "var(--font-sans)", fontSize: 14, fontWeight: activeTab === "sequence" ? 600 : 400,
            background: "none", border: "none",
            color: activeTab === "sequence" ? "var(--cds-text-primary)" : "var(--cds-text-secondary)",
            borderBottom: activeTab === "sequence" ? "2px solid var(--cds-interactive)" : "2px solid transparent",
            cursor: "pointer",
            transition: "all var(--tr-fast)",
          }}
        >
          Classification & Sequence
        </button>
      </div>

      {/* Content */}
      <div style={{ paddingTop: 8 }}>
        {activeTab === "releases" && <RunbookReleases />}
        {activeTab === "squads" && <RunbookSquads />}
        {activeTab === "sequence" && <RunbookSequence />}
      </div>
    </div>
  );
}
