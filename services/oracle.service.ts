/**
 * Oracle Connections Service — Frontend
 *
 * Wrapper untuk API calls ke /api/oracle/* endpoints.
 * Dipakai di Settings → Oracle tab dan AddPcrForm (transform preview).
 */

import { apiGet, apiPost, apiPut, apiDelete } from "@/lib/api-client";

// ─── Types ────────────────────────────────────────────────────────────────────

export type OracleEnvironment = "TEST_1" | "TEST_2" | "TEST_3" | "PRE_PROD" | "PROD";

export interface OracleConnection {
  environment:   OracleEnvironment;
  host:          string;
  port:          number;
  service_name:  string | null;
  sid:           string | null;
  username:      string;
  schema_prefix: string;
  is_active:     boolean;
  updated_at:    string;
  // password TIDAK ada — BE tidak pernah kirim ke FE
}

export interface OracleConnectionInput {
  host:          string;
  port:          number;
  service_name?: string | null;
  sid?:          string | null;
  username:      string;
  password?:     string; // kosong = tidak diubah
  schema_prefix: string;
  is_active:     boolean;
}

export interface SchemaMapping {
  id:          string;
  schema_name: string;
  environment: OracleEnvironment;
  prefix:      string;
}

export interface SchemaMappingInput {
  schema_name: string;
  environment: OracleEnvironment;
  prefix:      string;
}

export interface SqlTransformChange {
  from: string;
  to:   string;
}

export interface TransformPreviewResult {
  environment: OracleEnvironment;
  original:    string;
  transformed: string;
  changes:     SqlTransformChange[];
}

// ─── Oracle Connections ───────────────────────────────────────────────────────

/** Ambil list semua oracle connections (tanpa password) */
export async function getOracleConnections(): Promise<OracleConnection[]> {
  return apiGet<OracleConnection[]>("/oracle/connections");
}

/**
 * Simpan / update koneksi untuk satu environment.
 * Jika password tidak diisi, password lama tidak berubah.
 */
export async function saveOracleConnection(
  env: OracleEnvironment,
  data: OracleConnectionInput
): Promise<OracleConnection> {
  return apiPut<OracleConnection>(`/oracle/connections/${env}`, data);
}

/** Test koneksi ke Oracle untuk environment tertentu */
export async function testOracleConnection(
  env: OracleEnvironment,
  data?: Partial<OracleConnectionInput>
): Promise<{ environment: OracleEnvironment; success: boolean; error?: string }> {
  return apiPost(`/oracle/connections/${env}/test`, data ?? {});
}

// ─── Schema Mappings ──────────────────────────────────────────────────────────

/** List semua schema mappings, opsional filter per env */
export async function getSchemaMappings(
  environment?: OracleEnvironment
): Promise<SchemaMapping[]> {
  const qs = environment ? `?environment=${environment}` : "";
  return apiGet<SchemaMapping[]>(`/oracle/schema-mappings${qs}`);
}

/** Upsert satu schema mapping */
export async function saveSchemaMapping(
  data: SchemaMappingInput
): Promise<SchemaMapping> {
  return apiPut<SchemaMapping>("/oracle/schema-mappings", data);
}

/** Hapus satu schema mapping by ID */
export async function removeSchemaMapping(id: string): Promise<void> {
  return apiDelete(`/oracle/schema-mappings/${id}`);
}

// ─── Transform Preview ────────────────────────────────────────────────────────

/**
 * Preview transformasi SQL tanpa eksekusi ke Oracle.
 * Dipakai di AddPcrForm sebelum dry run untuk menampilkan diff schema.
 */
export async function previewSqlTransform(
  environment: OracleEnvironment,
  sqlText: string
): Promise<TransformPreviewResult> {
  return apiPost<TransformPreviewResult>("/oracle/transform-preview", {
    environment,
    sql_text: sqlText,
  });
}
