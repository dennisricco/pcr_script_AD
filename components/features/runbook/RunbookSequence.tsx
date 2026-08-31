"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { apiGet, apiPost, apiDelete } from "@/lib/api-client";

interface Release { id: string; release_tag: string; }
interface Squad { id: string; name: string; }
interface Pcr { id: string; pcrNumber: string; jiraTicketKey: string | null; title: string; releaseId: string | null; squadId: string | null; releaseOrderIndex: number | null; releaseTag: string | null; squadName: string | null; }

export default function RunbookSequence() {
  const [releases, setReleases] = useState<Release[]>([]);
  const [squads, setSquads] = useState<Squad[]>([]);
  const [pcrs, setPcrs] = useState<Pcr[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedRelease, setSelectedRelease] = useState<string>("");
  const [selectedSquad, setSelectedSquad] = useState<string>("");

  const [selectedPcrIds, setSelectedPcrIds] = useState<Set<string>>(new Set());

  async function loadData() {
    setLoading(true);
    try {
      const [relResp, sqResp, pcrResp] = await Promise.all([
        apiGet<{ data: Release[] }>("/runbook/releases"),
        apiGet<{ data: Squad[] }>("/runbook/squads"),
        apiGet<{ data: Pcr[] }>("/pcr?pageSize=1000")
      ]);
      setReleases(relResp.data);
      setSquads(sqResp.data);
      setPcrs(pcrResp.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadData(); }, []);

  const assignedPcrs = pcrs
    .filter(p => p.releaseId === selectedRelease)
    .sort((a, b) => (a.releaseOrderIndex ?? 0) - (b.releaseOrderIndex ?? 0));

  const availablePcrs = pcrs.filter(p => p.releaseId !== selectedRelease);

  async function handleAssign() {
    if (!selectedRelease || !selectedSquad) return alert("Select a Release and a Squad first.");
    if (selectedPcrIds.size === 0) return alert("Select at least one PCR to assign.");

    try {
      await apiPost("/runbook/assign", {
        releaseId: selectedRelease,
        squadId: selectedSquad,
        pcrIds: Array.from(selectedPcrIds)
      });
      setSelectedPcrIds(new Set());
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to assign");
    }
  }

  const [confirmUnassignId, setConfirmUnassignId] = useState<string | null>(null);

  async function executeUnassign() {
    if (!confirmUnassignId) return;
    const pcrId = confirmUnassignId;
    setConfirmUnassignId(null);
    try {
      await apiDelete(`/runbook/unassign/${pcrId}`);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to unassign");
    }
  }

  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // allow drop
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = async (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) return;

    const newOrder = [...assignedPcrs];
    const [draggedItem] = newOrder.splice(draggedIndex, 1);
    newOrder.splice(targetIndex, 0, draggedItem);

    // Immediately update local state to avoid flicker
    setPcrs(prev => {
      const copy = [...prev];
      newOrder.forEach((p, i) => {
        const found = copy.find(cp => cp.id === p.id);
        if (found) found.releaseOrderIndex = i + 1;
      });
      return copy;
    });
    setDraggedIndex(null);

    try {
      await apiPost("/runbook/sequence", {
        releaseId: selectedRelease,
        orderedPcrIds: newOrder.map(p => p.id)
      });
      // Do not call loadData() here to prevent full screen loading flicker.
      // The optimistic UI update already applied the new order locally.
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to save sequence");
      loadData(); // revert
    }
  };



  if (loading) return <div>Loading...</div>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Context selectors */}
      <div style={{ display: "flex", gap: 20, padding: 16, background: "var(--cds-layer-02)", border: "1px solid var(--cds-border-subtle)", alignItems: "flex-end" }}>
        <div style={{ flex: 1, minWidth: 200 }}>
          <label style={{ display: "block", fontSize: 11, color: "var(--cds-text-secondary)", marginBottom: 4 }}>Target Release</label>
          <Select 
            value={selectedRelease} 
            onChange={setSelectedRelease} 
            placeholder="-- Select Release --"
            options={[
              { value: "", label: "-- Select Release --" },
              ...releases.map(r => ({ value: r.id, label: r.release_tag }))
            ]}
            width="100%"
          />
        </div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <label style={{ display: "block", fontSize: 11, color: "var(--cds-text-secondary)", marginBottom: 4 }}>Target Squad</label>
          <Select 
            value={selectedSquad} 
            onChange={setSelectedSquad} 
            placeholder="-- Select Squad --"
            options={[
              { value: "", label: "-- Select Squad --" },
              ...squads.map(s => ({ value: s.id, label: s.name }))
            ]}
            width="100%"
          />
        </div>
      </div>

      {selectedRelease && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, alignItems: "start" }}>
          
          {/* Assigned PCRs */}
          <div style={{ border: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-02)" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-03)" }}>
              <h3 style={{ fontSize: 14, fontWeight: 600, margin: 0 }}>Sequence in Release</h3>
              <p style={{ fontSize: 11, color: "var(--cds-text-secondary)", margin: "4px 0 0" }}>These PCRs will execute in this exact order during Bulk Run.</p>
            </div>
            <div style={{ padding: 8, display: "flex", flexDirection: "column", gap: 4 }}>
              {assignedPcrs.length === 0 && <div style={{ padding: 12, color: "var(--cds-text-secondary)", fontSize: 13 }}>No PCRs assigned to this release.</div>}
              {assignedPcrs.map((p, i) => (
                <div 
                  key={p.id} 
                  draggable
                  onDragStart={(e) => handleDragStart(e, i)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, i)}
                  style={{ 
                    display: "flex", alignItems: "center", gap: 12, padding: "8px 12px", 
                    background: draggedIndex === i ? "var(--cds-layer-hover)" : "var(--cds-layer-01)", 
                    border: "1px solid var(--cds-border-subtle)",
                    cursor: "grab",
                    transition: "background var(--tr-fast)"
                  }}
                >
                  <div style={{ color: "var(--cds-text-secondary)", cursor: "grab", padding: "0 4px", display: "flex", alignItems: "center" }}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                      <circle cx="6" cy="4" r="1.5" />
                      <circle cx="6" cy="8" r="1.5" />
                      <circle cx="6" cy="12" r="1.5" />
                      <circle cx="10" cy="4" r="1.5" />
                      <circle cx="10" cy="8" r="1.5" />
                      <circle cx="10" cy="12" r="1.5" />
                    </svg>
                  </div>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: 13, fontWeight: 500 }}>
                      {p.pcrNumber} {p.jiraTicketKey ? <span style={{ color: "var(--cds-interactive)" }}>({p.jiraTicketKey})</span> : ""}
                    </span>
                    <span style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>{p.title} (Squad: {p.squadName})</span>
                  </div>
                  <button onClick={() => setConfirmUnassignId(p.id)} style={{ background: "none", border: "none", color: "var(--cds-support-error)", cursor: "pointer", fontSize: 12 }}>Unassign</button>
                </div>
              ))}
            </div>
          </div>

          {/* Available PCRs */}
          <div style={{ border: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-02)" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-03)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ fontSize: 14, fontWeight: 600, margin: 0 }}>Available PCRs</h3>
                <p style={{ fontSize: 11, color: "var(--cds-text-secondary)", margin: "4px 0 0" }}>Select PCRs to add to this Release & Squad.</p>
              </div>
              <Button size="sm" onClick={handleAssign} disabled={selectedPcrIds.size === 0 || !selectedSquad}>Assign {selectedPcrIds.size} PCR(s)</Button>
            </div>
            <div style={{ padding: 8, display: "flex", flexDirection: "column", gap: 4, maxHeight: 600, overflowY: "auto" }}>
              {availablePcrs.map(p => (
                <label key={p.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 12px", background: "var(--cds-layer-01)", border: "1px solid var(--cds-border-subtle)", cursor: "pointer" }}>
                  <input type="checkbox" checked={selectedPcrIds.has(p.id)} onChange={(e) => {
                    const newSet = new Set(selectedPcrIds);
                    if (e.target.checked) newSet.add(p.id);
                    else newSet.delete(p.id);
                    setSelectedPcrIds(newSet);
                  }} />
                  <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: 13, fontWeight: 500 }}>
                      {p.pcrNumber} {p.jiraTicketKey ? <span style={{ color: "var(--cds-interactive)" }}>({p.jiraTicketKey})</span> : ""}
                    </span>
                    <span style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>{p.title}</span>
                  </div>
                  {p.releaseTag && <span style={{ fontSize: 10, padding: "2px 6px", background: "var(--cds-layer-02)", color: "var(--cds-text-secondary)" }}>Currently in {p.releaseTag}</span>}
                </label>
              ))}
            </div>
          </div>

        </div>
      )}

      <ConfirmDialog 
        open={!!confirmUnassignId}
        title="Unassign PCR"
        message="Are you sure you want to remove this PCR from the release?"
        variant="danger"
        confirmLabel="Unassign"
        onConfirm={executeUnassign}
        onCancel={() => setConfirmUnassignId(null)}
      />
    </div>
  );
}
