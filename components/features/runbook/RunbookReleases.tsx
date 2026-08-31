"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { apiGet, apiPost, apiPatch, apiDelete } from "@/lib/api-client";

interface Release {
  id: string;
  release_tag: string;
  description: string;
  target_date: string | null;
  created_at: string;
}

export default function RunbookReleases() {
  const [releases, setReleases] = useState<Release[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<{ id?: string; release_tag: string; description: string; target_date: string }>({ release_tag: "", description: "", target_date: "" });

  async function loadData() {
    setLoading(true);
    try {
      const resp = await apiGet<{ data: Release[] }>("/runbook/releases");
      setReleases(resp.data);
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
        await apiPatch(`/runbook/releases/${form.id}`, {
          release_tag: form.release_tag, description: form.description, target_date: form.target_date || null
        });
      } else {
        await apiPost("/runbook/releases", {
          release_tag: form.release_tag, description: form.description, target_date: form.target_date || null
        });
      }
      setForm({ release_tag: "", description: "", target_date: "" });
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to save release");
    }
  }

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function executeDelete() {
    if (!confirmDeleteId) return;
    const id = confirmDeleteId;
    setConfirmDeleteId(null);
    try {
      await apiDelete(`/runbook/releases/${id}`);
      loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete release");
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
        <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>{form.id ? "Edit Release" : "Create Release"}</h3>
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>Release Name/Tag *</label>
            <input required value={form.release_tag} onChange={e => setForm({ ...form, release_tag: e.target.value })} style={inputStyle} placeholder="e.g. R6.0" />
          </div>
          <div>
            <label style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>Description</label>
            <input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} style={inputStyle} />
          </div>
          <div>
            <label style={{ fontSize: 11, color: "var(--cds-text-secondary)" }}>Target Date</label>
            <input type="date" value={form.target_date} onChange={e => setForm({ ...form, target_date: e.target.value })} style={inputStyle} />
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <Button type="submit" size="sm">{form.id ? "Update" : "Create"}</Button>
            {form.id && <Button type="button" variant="secondary" size="sm" onClick={() => setForm({ release_tag: "", description: "", target_date: "" })}>Cancel</Button>}
          </div>
        </form>
      </div>

      {/* List */}
      <div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ background: "var(--cds-layer-02)", borderBottom: "1px solid var(--cds-border-subtle)", textAlign: "left" }}>
              <th style={{ padding: "10px 12px" }}>Release Tag</th>
              <th style={{ padding: "10px 12px" }}>Target Date</th>
              <th style={{ padding: "10px 12px" }}>Description</th>
              <th style={{ padding: "10px 12px", width: 100 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={4} style={{ padding: 12 }}>Loading...</td></tr>}
            {!loading && releases.length === 0 && <tr><td colSpan={4} style={{ padding: 12, color: "var(--cds-text-secondary)" }}>No releases found.</td></tr>}
            {releases.map(r => (
              <tr key={r.id} style={{ borderBottom: "1px solid var(--cds-border-subtle)" }}>
                <td style={{ padding: "10px 12px", fontWeight: 500 }}>{r.release_tag}</td>
                <td style={{ padding: "10px 12px", color: "var(--cds-text-secondary)" }}>{r.target_date ? new Date(r.target_date).toLocaleDateString() : "-"}</td>
                <td style={{ padding: "10px 12px" }}>{r.description}</td>
                <td style={{ padding: "10px 12px", display: "flex", gap: 8 }}>
                  <button onClick={() => setForm({ id: r.id, release_tag: r.release_tag, description: r.description, target_date: r.target_date ? r.target_date.split('T')[0] : "" })} style={{ background: "none", border: "none", color: "var(--cds-interactive)", cursor: "pointer", fontSize: 12 }}>Edit</button>
                  <button onClick={() => setConfirmDeleteId(r.id)} style={{ background: "none", border: "none", color: "var(--cds-support-error)", cursor: "pointer", fontSize: 12 }}>Del</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog 
        open={!!confirmDeleteId}
        title="Delete Release"
        message="Are you sure you want to delete this release? This action cannot be undone."
        variant="danger"
        confirmLabel="Delete"
        onConfirm={executeDelete}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </div>
  );
}
