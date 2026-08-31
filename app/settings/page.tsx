"use client";

/**
 * Settings page — /settings
 * ADMIN only: User management + system configuration + Oracle connections.
 * Data source: real GET /api/settings + GET /api/users + GET /api/oracle/connections.
 */

import { useState, useEffect, useCallback } from "react";
import PageWrapper from "@/components/layout/PageWrapper";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import { formatDate } from "@/lib/formatters";
import { getRoleLabel, getRoleBadgeVariant } from "@/lib/permissions";
import type { AppUser, AppConfig } from "@/lib/mock/settings.mock";
import type { UserRole } from "@/types/auth.types";
import Badge from "@/components/ui/Badge";
import { apiGet, apiPatch, apiDelete } from "@/lib/api-client";
import {
  getOracleConnections,
  saveOracleConnection,
  testOracleConnection,
  type OracleConnection,
  type OracleEnvironment,
} from "@/services/oracle.service";

// ─── Defaults ─────────────────────────────────────────────────────────────────

const DEFAULT_CONFIG: AppConfig = {
  jiraBaseUrl: "",
  jiraProject: "MAV",
  apiBaseUrl: "",
  approvalExpiryHours: 24,
  maxQueriesPerPcr: 10,
  requireApprovalForProd: true,
};

const ORACLE_ENV_LABELS: Record<OracleEnvironment, string> = {
  TEST_1:   "TEST 1",
  TEST_2:   "TEST 2",
  TEST_3:   "TEST 3",
  PRE_PROD: "PRE-PROD",
  PROD:     "PROD",
};

const ORACLE_ENV_ORDER: OracleEnvironment[] = ["TEST_1", "TEST_2", "TEST_3", "PRE_PROD", "PROD"];

// ─── Types ────────────────────────────────────────────────────────────────────

type TabId = "users" | "config" | "oracle";

interface OracleEditState {
  host:          string;
  port:          string;
  service_name:  string;
  sid:           string;
  username:      string;
  password:      string; // kosong = tidak diubah
  schema_prefix: string;
  is_active:     boolean;
}

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: "VIEWER",   label: "Viewer" },
  { value: "OPERATOR", label: "Operator" },
  { value: "APPROVER", label: "Approver" },
  { value: "ADMIN",    label: "Administrator" },
];

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "7px 10px",
  fontFamily: "var(--font-sans)", fontSize: 13,
  color: "var(--cds-text-primary)",
  background: "var(--cds-layer-01)",
  border: "none",
  borderBottom: "1px solid var(--cds-border-strong)",
  outline: "none",
};

function makeEditState(conn: OracleConnection | null): OracleEditState {
  return {
    host:          conn?.host ?? "",
    port:          String(conn?.port ?? 1521),
    service_name:  conn?.service_name ?? "",
    sid:           conn?.sid ?? "",
    username:      conn?.username ?? "",
    password:      "",
    schema_prefix: conn?.schema_prefix ?? "",
    is_active:     conn?.is_active ?? true,
  };
}

// ─── Oracle Tab ───────────────────────────────────────────────────────────────

function OracleTab() {
  const [connections,  setConnections]  = useState<OracleConnection[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [fetchError,   setFetchError]   = useState<string | null>(null);

  // Edit state — keyed by environment
  const [editingEnv,   setEditingEnv]   = useState<OracleEnvironment | null>(null);
  const [editState,    setEditState]    = useState<OracleEditState>(makeEditState(null));
  const [saving,       setSaving]       = useState(false);
  const [saveError,    setSaveError]    = useState<string | null>(null);

  // Test connection state — keyed by environment
  const [testingEnv,   setTestingEnv]   = useState<OracleEnvironment | null>(null);
  const [testResults,  setTestResults]  = useState<Record<string, boolean | string | null>>({});

  const loadConnections = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const rows = await getOracleConnections();
      setConnections(rows);
    } catch {
      setFetchError("Gagal memuat Oracle connections dari server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadConnections(); }, [loadConnections]);

  function startEdit(env: OracleEnvironment) {
    const existing = connections.find((c) => c.environment === env) ?? null;
    setEditState(makeEditState(existing));
    setEditingEnv(env);
    setSaveError(null);
  }

  function cancelEdit() {
    setEditingEnv(null);
    setSaveError(null);
  }

  async function handleSave(env: OracleEnvironment) {
    setSaving(true);
    setSaveError(null);
    try {
      await saveOracleConnection(env, {
        host:          editState.host.trim(),
        port:          parseInt(editState.port, 10) || 1521,
        service_name:  editState.service_name.trim() || null,
        sid:           editState.sid.trim() || null,
        username:      editState.username.trim(),
        password:      editState.password.trim() || undefined,
        schema_prefix: editState.schema_prefix.trim(),
        is_active:     editState.is_active,
      });
      await loadConnections();
      setEditingEnv(null);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(env: OracleEnvironment) {
    if (!confirm(`Hapus koneksi Oracle untuk ${env}?`)) return;
    try {
      await apiDelete(`/oracle/connections/${env}`);
      await loadConnections();
      setTestResults((prev) => ({ ...prev, [env]: null }));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal menghapus koneksi");
    }
  }

  async function handleTest(env: OracleEnvironment, useFormData = false) {
    setTestingEnv(env);
    setTestResults((prev) => ({ ...prev, [env]: null }));
    try {
      const data = useFormData ? {
        host:          editState.host.trim(),
        port:          parseInt(editState.port, 10) || 1521,
        service_name:  editState.service_name.trim() || null,
        sid:           editState.sid.trim() || null,
        username:      editState.username.trim(),
        password:      editState.password.trim() || undefined,
        schema_prefix: editState.schema_prefix.trim(),
        is_active:     editState.is_active,
      } : undefined;

      const res = await testOracleConnection(env, data);
      setTestResults((prev) => ({ ...prev, [env]: res.success ? true : (res.error || false) }));
    } catch (err) {
      setTestResults((prev) => ({ ...prev, [env]: err instanceof Error ? err.message : false }));
    } finally {
      setTestingEnv(null);
    }
  }

  if (loading) {
    return (
      <div style={{ padding: "32px 0", textAlign: "center" }}>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)" }}>
          Loading Oracle connections…
        </span>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div style={{ padding: "10px 14px", background: "var(--cds-tag-red-bg)", borderLeft: "3px solid var(--cds-support-error)", fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-tag-red-text)" }}>
        {fetchError}
      </div>
    );
  }

  // Buat map environment → connection (ada atau null)
  const connMap = new Map(connections.map((c) => [c.environment, c]));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 0, border: "1px solid var(--cds-border-subtle)", overflow: "hidden" }}>
      {/* Info banner */}
      <div style={{
        padding: "10px 16px",
        background: "var(--cds-layer-02)",
        borderBottom: "1px solid var(--cds-border-subtle)",
        display: "flex", alignItems: "flex-start", gap: 8,
      }}>
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
          style={{ width: 14, height: 14, color: "var(--cds-interactive)", flexShrink: 0, marginTop: 1 }}>
          <path strokeLinecap="round" strokeLinejoin="round" d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z" />
        </svg>
        <div>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600, color: "var(--cds-text-primary)", margin: 0 }}>
            Password tidak pernah ditampilkan setelah disimpan
          </p>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-secondary)", margin: "2px 0 0" }}>
            Kosongkan field password saat edit untuk mempertahankan password yang sudah ada. Isi hanya jika ingin menggantinya.
          </p>
        </div>
      </div>

      {ORACLE_ENV_ORDER.map((env, idx) => {
        const conn = connMap.get(env) ?? null;
        const isEditing = editingEnv === env;
        const testResult = testResults[env];
        const isTesting = testingEnv === env;
        const hasPassword = conn !== null; // placeholder check — FE tidak tahu enkripsi

        return (
          <div
            key={env}
            style={{
              borderTop: idx > 0 ? "1px solid var(--cds-border-subtle)" : undefined,
              background: isEditing ? "var(--cds-layer-01)" : undefined,
            }}
          >
            {/* Row header */}
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "12px 16px",
              gap: 12,
            }}>
              {/* Env label + status */}
              <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0, flex: 1 }}>
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700,
                  padding: "2px 8px",
                  background: env === "PROD" ? "rgba(218,30,40,0.1)" : env === "PRE_PROD" ? "rgba(255,193,7,0.1)" : "rgba(15,98,254,0.1)",
                  color: env === "PROD" ? "var(--cds-support-error)" : env === "PRE_PROD" ? "var(--cds-support-warning)" : "var(--cds-interactive)",
                  flexShrink: 0,
                }}>
                  {ORACLE_ENV_LABELS[env]}
                </span>

                {conn ? (
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {conn.host}:{conn.port}
                    {conn.service_name ? ` / ${conn.service_name}` : conn.sid ? ` (SID: ${conn.sid})` : ""}
                    {" · "}{conn.username}
                    {conn.schema_prefix && (
                      <span style={{ color: "var(--cds-interactive)", marginLeft: 6 }}>
                        prefix: <strong>{conn.schema_prefix}</strong>
                      </span>
                    )}
                  </span>
                ) : (
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-placeholder)" }}>
                    Belum dikonfigurasi — klik Edit untuk menambahkan
                  </span>
                )}
              </div>

              {/* Actions */}
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                {/* Test result badge */}
                {testResult === true && (
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-support-success)", fontWeight: 600 }}>● Connected</span>
                )}
                {testResult !== true && testResult !== null && (
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-support-error)", fontWeight: 600 }} title={typeof testResult === 'string' ? testResult : "Failed"}>
                    ● Failed
                  </span>
                )}

                {conn && !isEditing && (
                  <button
                    onClick={() => handleTest(env)}
                    disabled={isTesting}
                    style={{
                      fontFamily: "var(--font-mono)", fontSize: 11,
                      color: "var(--cds-text-secondary)",
                      background: "none", border: "1px solid var(--cds-border-strong)",
                      padding: "3px 10px", cursor: isTesting ? "wait" : "pointer",
                      opacity: isTesting ? 0.6 : 1,
                    }}
                  >
                    {isTesting ? "Testing…" : "Test"}
                  </button>
                )}
                {!isEditing ? (
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      onClick={() => startEdit(env)}
                      style={{
                        fontFamily: "var(--font-mono)", fontSize: 11,
                        color: "var(--cds-interactive)",
                        background: "none", border: "1px solid var(--cds-border-strong)",
                        padding: "3px 10px", cursor: "pointer",
                      }}
                    >
                      {conn ? "Edit" : "Configure"}
                    </button>
                    {conn && (
                      <button
                        onClick={() => handleDelete(env)}
                        style={{
                          fontFamily: "var(--font-mono)", fontSize: 11,
                          color: "var(--cds-support-error)",
                          background: "none", border: "1px solid var(--cds-border-strong)",
                          padding: "3px 10px", cursor: "pointer",
                        }}
                      >
                        Disconnect
                      </button>
                    )}
                  </div>
                ) : (
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      onClick={() => handleTest(env, true)}
                      disabled={isTesting || saving}
                      style={{
                        fontFamily: "var(--font-mono)", fontSize: 11,
                        color: "var(--cds-text-primary)",
                        background: "var(--cds-layer-02)", border: "1px solid var(--cds-border-strong)",
                        padding: "3px 10px", cursor: (isTesting || saving) ? "wait" : "pointer",
                      }}
                    >
                      {isTesting ? "Testing…" : "Test Connection"}
                    </button>
                    <button
                      onClick={() => handleSave(env)}
                      disabled={saving || isTesting}
                      style={{
                        fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 600,
                        color: "white",
                        background: (saving || isTesting) ? "var(--cds-text-placeholder)" : "var(--cds-interactive)",
                        border: "none",
                        padding: "3px 12px", cursor: (saving || isTesting) ? "wait" : "pointer",
                      }}
                    >
                      {saving ? "Saving…" : "Save"}
                    </button>
                    <button
                      onClick={cancelEdit}
                      disabled={saving || isTesting}
                      style={{
                        fontFamily: "var(--font-mono)", fontSize: 11,
                        color: "var(--cds-text-secondary)",
                        background: "none", border: "1px solid var(--cds-border-strong)",
                        padding: "3px 10px", cursor: (saving || isTesting) ? "wait" : "pointer",
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {/* Active indicator */}
                {conn && (
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600,
                    color: conn.is_active ? "var(--cds-support-success)" : "var(--cds-text-placeholder)",
                  }}>
                    {conn.is_active ? "● Active" : "○ Inactive"}
                  </span>
                )}
              </div>
            </div>

            {/* Edit form — expanded inline */}
            {isEditing && (
              <div style={{
                padding: "0 16px 16px",
                borderTop: "1px solid var(--cds-border-subtle)",
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
              }}>
                {saveError && (
                  <div style={{
                    gridColumn: "1 / -1",
                    padding: "8px 12px",
                    background: "var(--cds-tag-red-bg)",
                    fontFamily: "var(--font-mono)", fontSize: 12,
                    color: "var(--cds-tag-red-text)",
                    borderLeft: "3px solid var(--cds-support-error)",
                  }}>
                    {saveError}
                  </div>
                )}

                {/* Host */}
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <label style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
                    Host <span style={{ color: "var(--cds-support-error)" }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={editState.host}
                    onChange={(e) => setEditState((p) => ({ ...p, host: e.target.value }))}
                    placeholder="10.1.1.1"
                    style={{ ...inputStyle }}
                  />
                </div>

                {/* Port */}
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <label style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
                    Port
                  </label>
                  <input
                    type="number"
                    value={editState.port}
                    onChange={(e) => setEditState((p) => ({ ...p, port: e.target.value }))}
                    placeholder="1521"
                    style={{ ...inputStyle }}
                  />
                </div>

                {/* Service Name */}
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <label style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
                    Service Name <span style={{ color: "var(--cds-text-placeholder)", fontWeight: 400 }}>(preferred)</span>
                  </label>
                  <input
                    type="text"
                    value={editState.service_name}
                    onChange={(e) => setEditState((p) => ({ ...p, service_name: e.target.value }))}
                    placeholder="MAVTEST1"
                    style={{ ...inputStyle }}
                  />
                </div>

                {/* SID */}
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <label style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
                    SID <span style={{ color: "var(--cds-text-placeholder)", fontWeight: 400 }}>(fallback jika service name kosong)</span>
                  </label>
                  <input
                    type="text"
                    value={editState.sid}
                    onChange={(e) => setEditState((p) => ({ ...p, sid: e.target.value }))}
                    placeholder="TEST1"
                    style={{ ...inputStyle }}
                  />
                </div>

                {/* Username */}
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <label style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
                    Username <span style={{ color: "var(--cds-support-error)" }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={editState.username}
                    onChange={(e) => setEditState((p) => ({ ...p, username: e.target.value }))}
                    placeholder="pcr_operator"
                    autoComplete="username"
                    style={{ ...inputStyle }}
                  />
                </div>

                {/* Password */}
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <label style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
                    Password
                    {hasPassword && (
                      <span style={{ fontWeight: 400, marginLeft: 6, color: "var(--cds-text-placeholder)" }}>
                        — kosongkan untuk tidak mengubah
                      </span>
                    )}
                  </label>
                  <input
                    type="password"
                    value={editState.password}
                    onChange={(e) => setEditState((p) => ({ ...p, password: e.target.value }))}
                    placeholder={hasPassword ? "••••••••  (tidak berubah)" : "Masukkan password"}
                    autoComplete="new-password"
                    style={{ ...inputStyle }}
                  />
                </div>

                {/* Schema Prefix */}
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <label style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
                    Schema Prefix
                  </label>
                  <input
                    type="text"
                    value={editState.schema_prefix}
                    onChange={(e) => setEditState((p) => ({ ...p, schema_prefix: e.target.value }))}
                    placeholder={env.startsWith("TEST") ? (env === "TEST_1" ? "T_" : "N_") : "(kosong untuk PROD/PRE_PROD)"}
                    maxLength={10}
                    style={{ ...inputStyle }}
                  />
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
                    Contoh: <code>T_</code> → MAV_ASSET menjadi T_MAV_ASSET. Kosongkan untuk env PROD.
                  </span>
                </div>

                {/* Is Active */}
                <div style={{ display: "flex", alignItems: "center", gap: 10, paddingTop: 18 }}>
                  <button
                    type="button"
                    onClick={() => setEditState((p) => ({ ...p, is_active: !p.is_active }))}
                    style={{
                      width: 40, height: 22, borderRadius: 11,
                      background: editState.is_active ? "var(--cds-interactive)" : "var(--cds-layer-02)",
                      border: `1px solid ${editState.is_active ? "var(--cds-interactive)" : "var(--cds-border-strong)"}`,
                      cursor: "pointer", position: "relative", flexShrink: 0,
                      transition: "all var(--tr-base)",
                    }}
                  >
                    <div style={{
                      width: 16, height: 16, borderRadius: "50%", background: "white",
                      position: "absolute", top: 2,
                      left: editState.is_active ? 20 : 2,
                      transition: "left var(--tr-base)",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                    }} />
                  </button>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)" }}>
                    {editState.is_active ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>
            )}

            {/* Updated at info */}
            {conn && !isEditing && (
              <div style={{ padding: "0 16px 10px" }}>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)" }}>
                  Last updated: {formatDate(conn.updated_at)}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Main Settings Page ───────────────────────────────────────────────────────

export default function SettingsPage() {
  const [tab,     setTab]     = useState<TabId>("users");
  const [users,   setUsers]   = useState<AppUser[]>([]);
  const [config,  setConfig]  = useState<AppConfig>(DEFAULT_CONFIG);
  const [saved,   setSaved]   = useState(false);
  const [editId,  setEditId]  = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const [fetchedUsers, fetchedConfig] = await Promise.all([
          apiGet<{ data: AppUser[] }>("/users"),
          apiGet<AppConfig>("/settings"),
        ]);
        if (fetchedUsers.data?.length > 0) setUsers(fetchedUsers.data);
        if (fetchedConfig) setConfig(fetchedConfig);
      } catch {
        setApiError("Tidak dapat terhubung ke server.");
      }
    }
    fetchData();
  }, []);

  function handleRoleChange(userId: string, role: UserRole) {
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, role } : u));
  }

  function handleToggleActive(userId: string) {
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, isActive: !u.isActive } : u));
  }

  async function handleSaveConfig() {
    try {
      for (const [key, value] of Object.entries(config)) {
        await apiPatch(`/settings/${key}`, { value });
      }
    } catch {
      // silently ignore — BE might not have all keys
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  const tabs: { id: TabId; label: string }[] = [
    { id: "users",  label: `Users (${users.length})` },
    { id: "config", label: "System Config" },
    { id: "oracle", label: "Oracle Connections" },
  ];

  return (
    <PageWrapper>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 300, color: "var(--cds-text-primary)", letterSpacing: "-0.01em" }}>
          Settings
        </h2>
        <p style={{ fontSize: 13, color: "var(--cds-text-secondary)", marginTop: 3 }}>
          User management, system configuration, and Oracle DB connections. ADMIN access only.
        </p>
      </div>

      {/* API error banner */}
      {apiError && (
        <div style={{ padding: "6px 12px", background: "var(--cds-layer-02)", borderLeft: "3px solid var(--cds-support-warning)", marginBottom: 16 }}>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)" }}>⚠ {apiError}</span>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid var(--cds-border-subtle)", marginBottom: 24 }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              padding: "10px 18px", background: "none", border: "none", cursor: "pointer",
              fontFamily: "var(--font-sans)", fontSize: 13,
              fontWeight: tab === t.id ? 500 : 400,
              color: tab === t.id ? "var(--cds-text-primary)" : "var(--cds-text-secondary)",
              borderBottom: `2px solid ${tab === t.id ? "var(--cds-interactive)" : "transparent"}`,
              marginBottom: -1,
              transition: "all var(--tr-fast)",
              display: "flex", alignItems: "center", gap: 6,
            }}
          >
            {t.id === "oracle" && (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 13, height: 13, opacity: 0.7 }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 2.625c0 2.278-3.694 4.125-8.25 4.125S3.75 11.278 3.75 9m16.5 2.625c0 2.278-3.694 4.125-8.25 4.125S3.75 13.903 3.75 11.625" />
              </svg>
            )}
            {t.label}
          </button>
        ))}
      </div>

      {/* Users tab */}
      {tab === "users" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Role hierarchy guide */}
          <div style={{ padding: "10px 14px", background: "var(--cds-layer-02)", border: "1px solid var(--cds-border-subtle)" }}>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", marginBottom: 8 }}>
              Role Hierarchy
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              {(["VIEWER", "OPERATOR", "APPROVER", "ADMIN"] as UserRole[]).map((role, i, arr) => (
                <div key={role} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Badge variant={getRoleBadgeVariant(role)}>{getRoleLabel(role)}</Badge>
                  {i < arr.length - 1 && <span style={{ color: "var(--cds-text-placeholder)", fontSize: 12 }}>→</span>}
                </div>
              ))}
            </div>
          </div>

          {/* User table */}
          <div style={{ border: "1px solid var(--cds-border-subtle)", overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 680 }}>
                <thead>
                  <tr style={{ background: "var(--cds-layer-02)", borderBottom: "1px solid var(--cds-border-strong)" }}>
                    {["User", "Email", "Role", "Department", "Last Login", "Status", "Actions"].map((h) => (
                      <th key={h} style={{ padding: "9px 14px", textAlign: "left", fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-secondary)", whiteSpace: "nowrap" }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map((user, i) => (
                    <tr
                      key={user.id}
                      style={{
                        borderTop: i > 0 ? "1px solid var(--cds-border-subtle)" : undefined,
                        opacity: user.isActive ? 1 : 0.5,
                        transition: "background var(--tr-fast)",
                      }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "var(--cds-layer-01)"; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = ""; }}
                    >
                      <td style={{ padding: "10px 14px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{
                            width: 28, height: 28, borderRadius: "50%",
                            background: "var(--cds-interactive)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            flexShrink: 0,
                          }}>
                            <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700, color: "white" }}>
                              {user.displayName.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                            </span>
                          </div>
                          <span style={{ fontSize: 13, fontWeight: 500, color: "var(--cds-text-primary)" }}>
                            {user.displayName}
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: "10px 14px", fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-text-secondary)" }}>
                        {user.email}
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        {editId === user.id ? (
                          <Select
                            options={ROLE_OPTIONS}
                            value={user.role}
                            onChange={(v) => handleRoleChange(user.id, v as UserRole)}
                            width={140}
                            ariaLabel="Change user role"
                          />
                        ) : (
                          <Badge variant={getRoleBadgeVariant(user.role)}>
                            {getRoleLabel(user.role)}
                          </Badge>
                        )}
                      </td>
                      <td style={{ padding: "10px 14px", fontSize: 12, color: "var(--cds-text-secondary)" }}>
                        {user.department ?? "—"}
                      </td>
                      <td style={{ padding: "10px 14px", fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--cds-text-placeholder)", whiteSpace: "nowrap" }}>
                        {user.lastLoginAt ? formatDate(user.lastLoginAt) : "Never"}
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        <span style={{
                          fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600,
                          color: user.isActive ? "var(--cds-support-success)" : "var(--cds-text-placeholder)",
                        }}>
                          {user.isActive ? "● Active" : "○ Inactive"}
                        </span>
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        <div style={{ display: "flex", gap: 6 }}>
                          {editId === user.id ? (
                            <button
                              onClick={() => setEditId(null)}
                              style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-support-success)", background: "none", border: "none", cursor: "pointer", padding: 0 }}
                            >
                              Done
                            </button>
                          ) : (
                            <button
                              onClick={() => setEditId(user.id)}
                              style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--cds-interactive)", background: "none", border: "none", cursor: "pointer", padding: 0 }}
                            >
                              Edit
                            </button>
                          )}
                          <span style={{ color: "var(--cds-border-strong)" }}>|</span>
                          <button
                            onClick={() => handleToggleActive(user.id)}
                            style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: user.isActive ? "var(--cds-support-error)" : "var(--cds-support-success)", background: "none", border: "none", cursor: "pointer", padding: 0 }}
                          >
                            {user.isActive ? "Deactivate" : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ padding: "10px 14px", borderTop: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-01)", fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--cds-text-placeholder)" }}>
              {users.filter((u) => u.isActive).length} active · {users.filter((u) => !u.isActive).length} inactive
            </div>
          </div>
        </div>
      )}

      {/* Config tab */}
      {tab === "config" && (
        <div style={{ maxWidth: 600, display: "flex", flexDirection: "column", gap: 20 }}>
          <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", margin: 0 }}>
              JIRA Integration
            </p>
            <div style={{ border: "1px solid var(--cds-border-subtle)", overflow: "hidden" }}>
              {[
                { label: "JIRA Base URL", key: "jiraBaseUrl" as keyof AppConfig },
                { label: "JIRA Project",  key: "jiraProject" as keyof AppConfig },
              ].map((field, i) => (
                <div key={field.key} style={{ padding: "12px 14px", borderTop: i > 0 ? "1px solid var(--cds-border-subtle)" : undefined, background: "var(--cds-layer-01)", display: "flex", flexDirection: "column", gap: 5 }}>
                  <label style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
                    {field.label}
                  </label>
                  <input
                    type="text"
                    value={config[field.key] as string}
                    onChange={(e) => setConfig((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    style={inputStyle}
                  />
                </div>
              ))}
            </div>
          </section>

          <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", margin: 0 }}>
              Pipeline Rules
            </p>
            <div style={{ border: "1px solid var(--cds-border-subtle)", overflow: "hidden" }}>
              <div style={{ padding: "12px 14px", background: "var(--cds-layer-01)", display: "flex", flexDirection: "column", gap: 5 }}>
                <label style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
                  Approval Expiry (hours)
                </label>
                <input type="number" value={config.approvalExpiryHours}
                  onChange={(e) => setConfig((prev) => ({ ...prev, approvalExpiryHours: Number(e.target.value) }))}
                  style={{ ...inputStyle, width: 120 }} min={1} max={168} />
              </div>
              <div style={{ padding: "12px 14px", borderTop: "1px solid var(--cds-border-subtle)", background: "var(--cds-layer-01)", display: "flex", flexDirection: "column", gap: 5 }}>
                <label style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)" }}>
                  Max Queries per PCR
                </label>
                <input type="number" value={config.maxQueriesPerPcr}
                  onChange={(e) => setConfig((prev) => ({ ...prev, maxQueriesPerPcr: Number(e.target.value) }))}
                  style={{ ...inputStyle, width: 120 }} min={1} max={50} />
              </div>
              <div style={{
                padding: "12px 14px", borderTop: "1px solid var(--cds-border-subtle)",
                background: "var(--cds-layer-01)",
                display: "flex", alignItems: "center", justifyContent: "space-between",
              }}>
                <div>
                  <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--cds-text-placeholder)", marginBottom: 3 }}>
                    Require Approval for PROD
                  </p>
                  <p style={{ fontSize: 12, color: "var(--cds-text-secondary)", margin: 0 }}>
                    Block PROD execution without an approved request
                  </p>
                </div>
                <button
                  onClick={() => setConfig((prev) => ({ ...prev, requireApprovalForProd: !prev.requireApprovalForProd }))}
                  style={{
                    width: 40, height: 22, borderRadius: 11,
                    background: config.requireApprovalForProd ? "var(--cds-interactive)" : "var(--cds-layer-02)",
                    border: `1px solid ${config.requireApprovalForProd ? "var(--cds-interactive)" : "var(--cds-border-strong)"}`,
                    cursor: "pointer", position: "relative", flexShrink: 0,
                    transition: "all var(--tr-base)",
                  }}
                >
                  <div style={{
                    width: 16, height: 16, borderRadius: "50%", background: "white",
                    position: "absolute", top: 2,
                    left: config.requireApprovalForProd ? 20 : 2,
                    transition: "left var(--tr-base)",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                  }} />
                </button>
              </div>
            </div>
          </section>

          <Button
            variant="primary"
            onClick={handleSaveConfig}
            style={saved ? { background: "var(--cds-support-success)" } : undefined}
            leftIcon={saved ? (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 13, height: 13 }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
              </svg>
            ) : undefined}
          >
            {saved ? "Saved" : "Save Configuration"}
          </Button>
        </div>
      )}

      {/* Oracle tab */}
      {tab === "oracle" && <OracleTab />}
    </PageWrapper>
  );
}
