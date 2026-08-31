-- =============================================================================
-- PCRAD — Oracle Connections & Schema Mappings
-- Jalankan di: Supabase Dashboard → SQL Editor
-- Urutan: setelah 001_initial_schema.sql
-- =============================================================================

-- =============================================================================
-- TABLE: oracle_connections
-- Konfigurasi koneksi Oracle per environment.
-- Password disimpan terenkripsi (AES-256 via BE).
-- Hanya ADMIN yang bisa edit — dihandle di BE via requireExactRole('ADMIN').
-- =============================================================================

CREATE TABLE oracle_connections (
  environment     VARCHAR(20)  PRIMARY KEY,  -- TEST_1 | TEST_2 | TEST_3 | PRE_PROD | PROD
  host            VARCHAR(255) NOT NULL,
  port            INTEGER      NOT NULL DEFAULT 1521,
  service_name    VARCHAR(100),              -- preferred (dipakai kalau tidak null)
  sid             VARCHAR(100),              -- fallback jika service_name null
  username        VARCHAR(100) NOT NULL,
  password_enc    TEXT         NOT NULL,     -- AES-256-CBC encrypted, key dari env BE
  schema_prefix   VARCHAR(10)  NOT NULL DEFAULT '',  -- e.g. T_, N_, '' untuk PROD
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  updated_by      UUID         REFERENCES users(id) ON DELETE SET NULL,
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_service_or_sid CHECK (
    service_name IS NOT NULL OR sid IS NOT NULL
  )
);

COMMENT ON TABLE oracle_connections IS
  'Koneksi Oracle per environment. Password dienkripsi AES-256 oleh BE. '
  'Hanya ADMIN yang bisa edit. schema_prefix digunakan untuk transformasi SQL saat dry run.';

COMMENT ON COLUMN oracle_connections.password_enc IS
  'AES-256-CBC encrypted password. Key disimpan di env var BE (ORACLE_ENC_KEY). '
  'Nilai plain text TIDAK PERNAH dikembalikan ke FE.';

COMMENT ON COLUMN oracle_connections.schema_prefix IS
  'Prefix yang ditambahkan ke schema name saat dry run/eksekusi ke env ini. '
  'TEST_1: T_  |  TEST_2: N_  |  TEST_3: N_  |  PRE_PROD: (kosong)  |  PROD: (kosong)';

-- RLS
ALTER TABLE oracle_connections ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- TABLE: schema_mappings
-- Override prefix per schema per environment.
-- Kalau tidak ada row untuk kombinasi (schema, env) tertentu,
-- fallback ke oracle_connections.schema_prefix.
-- =============================================================================

CREATE TABLE schema_mappings (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  schema_name   VARCHAR(50) NOT NULL,   -- e.g. MAV_, BO_, CUST, ENCRY, PRO
  environment   VARCHAR(20) NOT NULL REFERENCES oracle_connections(environment) ON DELETE CASCADE,
  prefix        VARCHAR(10) NOT NULL,   -- prefix yang menggantikan schema_prefix global
  updated_by    UUID        REFERENCES users(id) ON DELETE SET NULL,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_schema_env UNIQUE (schema_name, environment)
);

COMMENT ON TABLE schema_mappings IS
  'Override prefix per schema per env. Kalau tidak ada, '
  'pakai oracle_connections.schema_prefix sebagai default.';

ALTER TABLE schema_mappings ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- DEFAULT DATA — sesuai dengan requirement:
-- TEST_1 → prefix T_
-- TEST_2 → prefix N_
-- TEST_3 → prefix N_
-- PRE_PROD → prefix kosong (schema sama dengan PROD)
-- PROD → prefix kosong
--
-- Password placeholder: 'PLACEHOLDER' (harus di-update via Settings sebelum dipakai)
-- Enkripsi akan dilakukan saat admin save via API — bukan di sini.
-- =============================================================================

INSERT INTO oracle_connections (environment, host, port, service_name, sid, username, password_enc, schema_prefix) VALUES
  ('TEST_1',   'localhost', 1521, NULL, 'TEST1',   'pcr_operator', 'PLACEHOLDER', 'T_'),
  ('TEST_2',   'localhost', 1521, NULL, 'TEST2',   'pcr_operator', 'PLACEHOLDER', 'N_'),
  ('TEST_3',   'localhost', 1521, NULL, 'TEST3',   'pcr_operator', 'PLACEHOLDER', 'N_'),
  ('PRE_PROD', 'localhost', 1521, NULL, 'PREPROD',  'pcr_operator', 'PLACEHOLDER', ''),
  ('PROD',     'localhost', 1521, NULL, 'PROD',     'pcr_operator', 'PLACEHOLDER', '');
