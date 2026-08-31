"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import PageWrapper from "@/components/layout/PageWrapper";
import ReleaseCard from "@/components/features/pcr/ReleaseCard";
import { apiGet } from "@/lib/api-client";
import type { PcrRecord, PcrReleaseGroup } from "@/types/pcr.types";

export default function PcrReleasesPage() {
  const [search,  setSearch]  = useState("");
  const [groups,  setGroups]  = useState<PcrReleaseGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchReleases() {
      try {
        const data = await apiGet<any[]>("/pcr/by-release");
        const converted: PcrReleaseGroup[] = data.map((group) => ({
          release: {
            id: group.release.id,
            releaseTag: group.release.releaseTag,
            description: group.release.description || "",
            pcrCount: group.pcrs.length,
            doneCount: group.pcrs.filter((p: any) => p.status === "completed").length,
            createdAt: new Date().toISOString(),
          },
          pcrs: group.pcrs,
        }));
        setGroups(converted);
      } catch {
        setGroups([]);
      } finally {
        setLoading(false);
      }
    }
    fetchReleases();
  }, []);

  const filtered = groups.filter(
    ({ release }) =>
      !search ||
      release.releaseTag.toLowerCase().includes(search.toLowerCase()) ||
      release.description.toLowerCase().includes(search.toLowerCase())
  );

  const totalPcrs = groups.reduce((s, g) => s + g.pcrs.length, 0);
  const donePcrs  = groups.reduce((s, g) => s + g.pcrs.filter((p) => p.status === "completed").length, 0);

  return (
    <PageWrapper>
      {/* Header */}
      <div style={{ marginBottom: 24, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <Link href="/pcr" style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-interactive)", textDecoration: "none" }}>
              ← PCR List
            </Link>
            <span style={{ color: "var(--cds-border-strong)" }}>/</span>
            <h2 style={{ fontSize: 20, fontWeight: 300, color: "var(--cds-text-primary)", letterSpacing: "-0.01em", margin: 0 }}>
              Release Groups
            </h2>
          </div>
          <p style={{ fontSize: 13, color: "var(--cds-text-secondary)", margin: 0 }}>
            PCRs grouped by release. Run an entire release at once across any environment.
          </p>
        </div>

        <input
          type="search"
          placeholder="Search release…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            height: 32, padding: "0 12px", width: 200,
            background: "var(--cds-layer-01)", border: "none",
            borderBottom: "1px solid var(--cds-border-strong)",
            color: "var(--cds-text-primary)", fontFamily: "var(--font-sans)", fontSize: 13, outline: "none",
          }}
        />
      </div>

      {/* Summary */}
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(3, 1fr)",
        border: "1px solid var(--cds-border-subtle)",
        marginBottom: 24, overflow: "hidden",
      }}>
        {[
          { label: "Releases",       value: groups.length },
          { label: "Total PCRs",     value: totalPcrs },
          { label: "PCRs Completed", value: donePcrs, accent: true },
        ].map((t, i) => (
          <div key={t.label} style={{
            background: "var(--cds-layer-01)", padding: "12px 18px",
            borderRight: i < 2 ? "1px solid var(--cds-border-subtle)" : undefined,
          }}>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 9, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", marginBottom: 6 }}>
              {t.label}
            </p>
            <p style={{ fontSize: 28, fontWeight: 300, letterSpacing: "-0.03em", color: t.accent ? "var(--cds-support-success)" : "var(--cds-text-primary)", margin: 0 }}>
              {t.value}
            </p>
          </div>
        ))}
      </div>

      {/* Release groups */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {loading ? (
          <div style={{ padding: "48px 16px", textAlign: "center" }}>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)" }}>
              Loading releases…
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: "48px 16px", textAlign: "center" }}>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)" }}>
              {search ? `No releases match "${search}"` : "No PCR releases found."}
            </p>
          </div>
        ) : (
          filtered.map((group) => (
            <ReleaseCard key={group.release.id} group={group} />
          ))
        )}
      </div>
    </PageWrapper>
  );
}
