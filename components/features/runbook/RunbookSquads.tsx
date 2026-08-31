"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { apiGet, apiPost, apiPatch, apiDelete } from "@/lib/api-client";

interface Squad {
  id: string;
  name: string;
  description: string;
  created_at: string;
}

export default function RunbookSquads() {
  const [squads, setSquads] = useState<Squad[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<{ id?: string; name: string; description: string }>({ name: "", description: "" });

  async function loadData() {
    setLoading(true);
    try {
      const resp = await apiGet<{ data: Squad[] }>("/runbook/squads");
      setSquads(resp.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadData(); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (form.id) {
        await apiPatch(`/runbook/squads/${form.id}`, { name: form.name, description: form.description });
      } else {
        await apiPost("/runbook/squads", { name: form.name, description: form.description });
      }
      setForm({ name: "", description: "" });
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to save squad");
    }
  }

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function executeDelete() {
    if (!confirmDeleteId) return;
    const id = confirmDeleteId;
    setConfirmDeleteId(null);
    try {
      await apiDelete(`/runbook/squads/${id}`);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete squad");
    }
  }

  const inputStyle: React.CSSProperties = {
    padding: "8px 12px", fontFamily: "var(--font-sans)", fontSize: 13,
    background: "var(--cds-layer-01)", border: "none", borderBottom: "1px solid var(--cds-border-strong)",
    color: "var(--cds-text-primary)", outline: "none", width: "100%"
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 24 }}>
      {/* Form */}
      <div style={{ background: "var(--cds-layer-02)", padding: 16, border: "1px solid var(--cds-border-subtle)" }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>{form.id ? "Edit Squad" : "Create Squad"}</h3>
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>Squad Name *</label>
            <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} style={inputStyle} placeholder="e.g. Core Team" />
          </div>
          <div>
            <label style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>Description</label>
            <input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} style={inputStyle} />
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <Button type="submit" size="sm">{form.id ? "Update" : "Create"}</Button>
            {form.id && <Button type="button" variant="secondary" size="sm" onClick={() => setForm({ name: "", description: "" })}>Cancel</Button>}
          </div>
        </form>
      </div>

      {/* List */}
      <div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ background: "var(--cds-layer-02)", borderBottom: "1px solid var(--cds-border-subtle)", textAlign: "left" }}>
              <th style={{ padding: "10px 12px" }}>Squad Name</th>
              <th style={{ padding: "10px 12px" }}>Description</th>
              <th style={{ padding: "10px 12px", width: 100 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={3} style={{ padding: 12 }}>Loading...</td></tr>}
            {!loading && squads.length === 0 && <tr><td colSpan={3} style={{ padding: 12, color: "var(--cds-text-secondary)" }}>No squads found.</td></tr>}
            {squads.map(r => (
              <tr key={r.id} style={{ borderBottom: "1px solid var(--cds-border-subtle)" }}>
                <td style={{ padding: "10px 12px", fontWeight: 500 }}>{r.name}</td>
                <td style={{ padding: "10px 12px" }}>{r.description}</td>
                <td style={{ padding: "10px 12px", display: "flex", gap: 8 }}>
                  <button onClick={() => setForm({ id: r.id, name: r.name, description: r.description })} style={{ background: "none", border: "none", color: "var(--cds-interactive)", cursor: "pointer", fontSize: 12 }}>Edit</button>
                  <button onClick={() => setConfirmDeleteId(r.id)} style={{ background: "none", border: "none", color: "var(--cds-support-error)", cursor: "pointer", fontSize: 12 }}>Del</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog 
        open={!!confirmDeleteId}
        title="Delete Squad"
        message="Are you sure you want to delete this squad? This action cannot be undone."
        variant="danger"
        confirmLabel="Delete"
        onConfirm={executeDelete}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </div>
  );
}
