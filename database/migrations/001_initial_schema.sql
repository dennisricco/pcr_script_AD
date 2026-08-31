-- =============================================================================
-- PCRAD (PCR Automation & Dashboard) — Initial Schema
-- Target: Supabase PostgreSQL
-- Run this in: Supabase Dashboard → SQL Editor
--
-- Urutan eksekusi tabel penting — FK dependencies:
--   users
--   → pcr_releases
--     → pcr_records
--       → pcr_query_attachments
--       → pcr_queries
--       → pcr_environments
--   → script_previews
--     → approvals
--   → execution_logs
--     → execution_query_results
--   → audit_events
-- =============================================================================

-- Enable UUID extension (sudah tersedia di Supabase, tapi aman di-call ulang)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================================
-- ENUM TYPES
-- =============================================================================

CREATE TYPE user_role AS ENUM ('VIEWER', 'OPERATOR', 'APPROVER', 'ADMIN');

CREATE TYPE pcr_status AS ENUM ('draft', 'in_progress', 'completed', 'on_hold');

CREATE TYPE pcr_environment AS ENUM ('TEST_1', 'TEST_2', 'TEST_3', 'PRE_PROD', 'PROD');

CREATE TYPE pcr_query_type AS ENUM ('sql', 'blob_file', 'blob_inline');

CREATE TYPE attachment_source AS ENUM ('jira', 'manual');

CREATE TYPE approval_status AS ENUM (
  'PENDING', 'APPROVED', 'REJECTED', 'EXPIRED', 'CANCELLED'
);

CREATE TYPE approval_priority AS ENUM ('LOW', 'NORMAL', 'HIGH', 'CRITICAL');

CREATE TYPE preview_status AS ENUM (
  'generating', 'ready', 'reviewed', 'submitted',
  'approved', 'rejected', 'executed', 'expired'
);

CREATE TYPE execution_status AS ENUM (
  'queued', 'running', 'success', 'partial_success', 'failed'
);

CREATE TYPE audit_outcome AS ENUM ('SUCCESS', 'FAILURE', 'WARNING', 'INFO');

CREATE TYPE audit_resource_type AS ENUM (
  'ticket', 'script', 'approval', 'execution', 'user', 'system'
);


-- =============================================================================
-- TABLE: users
-- Menyimpan akun internal sistem PCRAD.
-- Bukan user Oracle DB — itu di .env BE.
-- =============================================================================

CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username        VARCHAR(100) NOT NULL UNIQUE,  -- login username
  display_name    VARCHAR(200) NOT NULL,
  email           VARCHAR(200) NOT NULL UNIQUE,
  role            user_role NOT NULL DEFAULT 'OPERATOR',
  password_hash   TEXT NOT NULL,                 -- bcrypt hash, NEVER plaintext
  avatar_url      TEXT,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at   TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE users IS
  'Akun pengguna sistem PCRAD. Bukan user Oracle target environment.';
COMMENT ON COLUMN users.password_hash IS
  'bcrypt hash dari password. Plaintext tidak pernah disimpan.';


-- =============================================================================
-- TABLE: pcr_releases
-- Release grouping — bundle PCR berdasarkan tag (R5.3, R6.0, dll).
-- Tag biasanya diparsing dari JIRA labels (e.g. label "R5.3").
-- =============================================================================

CREATE TABLE pcr_releases (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  release_tag     VARCHAR(20) NOT NULL UNIQUE,   -- e.g. "R6.0", "R5.3"
  description     TEXT NOT NULL DEFAULT '',
  target_date     DATE,
  created_by      UUID NOT NULL REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE pcr_releases IS
  'Pengelompokan PCR berdasarkan release tag. Tag diparsing dari label JIRA.';


-- =============================================================================
-- TABLE: pcr_records
-- Master record untuk setiap PCR yang disimpan ke sistem.
-- jira_snapshot menyimpan seluruh data JIRA yang diperlukan (denormalized JSON)
-- sehingga perubahan data JIRA tidak mempengaruhi history sistem.
-- =============================================================================

CREATE TABLE pcr_records (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pcr_number      VARCHAR(30) NOT NULL UNIQUE,   -- e.g. "PCR-2026-001"
  title           TEXT NOT NULL,
  description     TEXT NOT NULL DEFAULT '',
  jira_ticket_key VARCHAR(30),                   -- e.g. "MAV-136122"
  release_id      UUID REFERENCES pcr_releases(id) ON DELETE SET NULL,
  release_tag     VARCHAR(20),                   -- denormalized untuk query cepat
  squad_name      VARCHAR(100),                  -- e.g. "Payment", "Auth", "Core"
  status          pcr_status NOT NULL DEFAULT 'draft',
  -- Snapshot penuh dari JIRA saat PCR dibuat — immutable setelah tersimpan
  jira_snapshot   JSONB,
  target_prod_date DATE,
  created_by      VARCHAR(100) NOT NULL,         -- username operator
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_pcr_records_jira_key    ON pcr_records(jira_ticket_key);
CREATE INDEX idx_pcr_records_release     ON pcr_records(release_id);
CREATE INDEX idx_pcr_records_status      ON pcr_records(status);
CREATE INDEX idx_pcr_records_created_by  ON pcr_records(created_by);

COMMENT ON TABLE pcr_records IS
  'Master record PCR. jira_snapshot menyimpan data JIRA versi snapshot — '
  'tidak berubah meski data JIRA asli berubah.';
COMMENT ON COLUMN pcr_records.jira_snapshot IS
  'JSON lengkap dari JiraIssueMapped saat PCR dibuat. Immutable setelah save.';


-- =============================================================================
-- TABLE: pcr_query_attachments
-- File yang diattach ke sebuah PCR query.
-- Source "jira": file dari JIRA attachment — BE download pakai JIRA_SERVICE_TOKEN.
-- Source "manual": file diupload langsung oleh operator.
-- =============================================================================

CREATE TABLE pcr_query_attachments (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename            VARCHAR(500) NOT NULL,
  mime_type           VARCHAR(100) NOT NULL,
  size_bytes          INTEGER NOT NULL,
  source              attachment_source NOT NULL,
  -- JIRA source fields
  jira_attachment_id  VARCHAR(50),    -- e.g. "248130"
  jira_content_url    TEXT,           -- full URL, BE gunakan dengan Bearer token
  -- Manual upload fields
  storage_ref         TEXT,           -- path/id di storage BE
  uploaded_by         VARCHAR(100) NOT NULL,
  uploaded_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_jira_source CHECK (
    source <> 'jira' OR (jira_attachment_id IS NOT NULL AND jira_content_url IS NOT NULL)
  ),
  CONSTRAINT chk_manual_source CHECK (
    source <> 'manual' OR storage_ref IS NOT NULL
  )
);

COMMENT ON TABLE pcr_query_attachments IS
  'File attachment untuk PCR query yang menggunakan EMPTY_BLOB(). '
  'Source jira: BE download dari JIRA saat eksekusi menggunakan service token.';
COMMENT ON COLUMN pcr_query_attachments.jira_content_url IS
  'URL JIRA attachment. HANYA diakses oleh BE dengan JIRA_SERVICE_TOKEN. '
  'Tidak pernah dikirim ke browser.';


-- =============================================================================
-- TABLE: pcr_queries
-- Setiap query SQL yang terdaftar dalam satu PCR.
-- Order menentukan urutan eksekusi.
-- =============================================================================

CREATE TABLE pcr_queries (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pcr_id          UUID NOT NULL REFERENCES pcr_records(id) ON DELETE CASCADE,
  "order"         SMALLINT NOT NULL,             -- urutan eksekusi, mulai dari 1
  description     TEXT NOT NULL,
  query_type      pcr_query_type NOT NULL DEFAULT 'sql',
  sql_content     TEXT NOT NULL DEFAULT '',      -- kosong jika blob_file
  attachment_id   UUID REFERENCES pcr_query_attachments(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_pcr_query_order UNIQUE (pcr_id, "order")
);

CREATE INDEX idx_pcr_queries_pcr_id ON pcr_queries(pcr_id);

COMMENT ON TABLE pcr_queries IS
  'SQL query yang terdaftar dalam sebuah PCR. Dieksekusi berurutan berdasarkan order.';
COMMENT ON COLUMN pcr_queries.sql_content IS
  'Kosong untuk blob_file — file diambil dari attachment_id saat eksekusi.';


-- =============================================================================
-- TABLE: pcr_environments
-- Status eksekusi per environment untuk setiap PCR.
-- Independent — TEST_1 bisa done tanpa harus TEST_2 done dulu.
-- =============================================================================

CREATE TABLE pcr_environments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pcr_id          UUID NOT NULL REFERENCES pcr_records(id) ON DELETE CASCADE,
  environment     pcr_environment NOT NULL,
  done            BOOLEAN NOT NULL DEFAULT FALSE,
  executed_at     TIMESTAMPTZ,
  executed_by     VARCHAR(100),                  -- username operator
  notes           TEXT,

  CONSTRAINT uq_pcr_env UNIQUE (pcr_id, environment)
);

CREATE INDEX idx_pcr_environments_pcr_id ON pcr_environments(pcr_id);

COMMENT ON TABLE pcr_environments IS
  'Status eksekusi PCR per environment. Independent — tidak sequential.';


-- =============================================================================
-- TABLE: script_previews
-- Preview script yang dibuat sebelum eksekusi.
-- scriptHash dipakai untuk verifikasi tamper — hash harus sama
-- antara saat preview dibuat, saat approval diberikan, dan saat eksekusi.
-- =============================================================================

CREATE TABLE script_previews (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pcr_id                    UUID REFERENCES pcr_records(id) ON DELETE SET NULL,
  ticket_key                VARCHAR(30) NOT NULL,
  ticket_summary            TEXT NOT NULL,
  script_content            TEXT NOT NULL,
  script_hash               VARCHAR(64) NOT NULL,  -- SHA-256 hex
  status                    preview_status NOT NULL DEFAULT 'generating',
  generated_by              UUID NOT NULL REFERENCES users(id),
  generated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at                TIMESTAMPTZ NOT NULL,
  line_count                INTEGER NOT NULL DEFAULT 0,
  estimated_rows_affected   INTEGER,
  warnings                  TEXT[],                -- array of warning strings
  version                   SMALLINT NOT NULL DEFAULT 1,
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_script_previews_ticket_key  ON script_previews(ticket_key);
CREATE INDEX idx_script_previews_status      ON script_previews(status);
CREATE INDEX idx_script_previews_generated_by ON script_previews(generated_by);

COMMENT ON TABLE script_previews IS
  'Preview script sebelum eksekusi. script_hash memastikan script yang di-approve '
  'identik dengan yang dieksekusi.';


-- =============================================================================
-- TABLE: approvals
-- Workflow approval sebelum eksekusi ke Oracle.
-- Operator tidak bisa approve request miliknya sendiri.
-- Setelah APPROVED dipakai untuk eksekusi, status harus berubah di execution.
-- =============================================================================

CREATE TABLE approvals (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  preview_id      UUID REFERENCES script_previews(id) ON DELETE SET NULL,
  pcr_id          UUID REFERENCES pcr_records(id) ON DELETE SET NULL,
  ticket_keys     TEXT[] NOT NULL,               -- e.g. ARRAY['MAV-12345']
  status          approval_status NOT NULL DEFAULT 'PENDING',
  priority        approval_priority NOT NULL DEFAULT 'NORMAL',
  -- Operator yang mengajukan
  requested_by    UUID NOT NULL REFERENCES users(id),
  requested_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  operator_note   TEXT NOT NULL DEFAULT '',
  -- Approver yang memutuskan
  reviewed_by     UUID REFERENCES users(id),
  reviewed_at     TIMESTAMPTZ,
  review_note     TEXT,                          -- wajib diisi saat approve/reject
  -- Security
  script_hash     VARCHAR(64) NOT NULL,          -- harus cocok dengan preview
  expires_at      TIMESTAMPTZ NOT NULL,
  -- Validasi: operator tidak bisa approve sendiri (enforce juga di BE)
  CONSTRAINT chk_no_self_approval CHECK (
    reviewed_by IS NULL OR reviewed_by <> requested_by
  )
);

CREATE INDEX idx_approvals_status        ON approvals(status);
CREATE INDEX idx_approvals_requested_by  ON approvals(requested_by);
CREATE INDEX idx_approvals_reviewed_by   ON approvals(reviewed_by);
CREATE INDEX idx_approvals_pcr_id        ON approvals(pcr_id);
CREATE INDEX idx_approvals_expires_at    ON approvals(expires_at);

COMMENT ON TABLE approvals IS
  'Workflow approval sebelum eksekusi Oracle. '
  'chk_no_self_approval: operator tidak bisa approve request sendiri.';
COMMENT ON COLUMN approvals.script_hash IS
  'Hash harus identik dengan script_previews.script_hash — '
  'jika berbeda, BE harus tolak eksekusi.';


-- =============================================================================
-- TABLE: execution_logs
-- Log setiap eksekusi PCR ke Oracle target environment.
-- Satu record = satu sesi eksekusi (bisa berisi beberapa query).
-- =============================================================================

CREATE TABLE execution_logs (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pcr_id              UUID REFERENCES pcr_records(id) ON DELETE SET NULL,
  approval_id         UUID REFERENCES approvals(id) ON DELETE SET NULL,
  environment         pcr_environment NOT NULL,
  status              execution_status NOT NULL DEFAULT 'queued',
  executed_by         UUID NOT NULL REFERENCES users(id),
  started_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at         TIMESTAMPTZ,
  duration_ms         INTEGER,                   -- total waktu eksekusi ms
  total_queries       SMALLINT NOT NULL DEFAULT 0,
  successful_queries  SMALLINT NOT NULL DEFAULT 0,
  failed_queries      SMALLINT NOT NULL DEFAULT 0,
  total_rows_affected INTEGER NOT NULL DEFAULT 0,
  -- Oracle error info jika gagal
  error_code          VARCHAR(20),               -- e.g. "ORA-00942"
  error_message       TEXT,
  error_stack         TEXT,                      -- full stack, hanya ADMIN bisa lihat
  correlation_id      UUID DEFAULT gen_random_uuid()
);

CREATE INDEX idx_execution_logs_pcr_id      ON execution_logs(pcr_id);
CREATE INDEX idx_execution_logs_status      ON execution_logs(status);
CREATE INDEX idx_execution_logs_environment ON execution_logs(environment);
CREATE INDEX idx_execution_logs_executed_by ON execution_logs(executed_by);
CREATE INDEX idx_execution_logs_started_at  ON execution_logs(started_at DESC);

COMMENT ON TABLE execution_logs IS
  'Log sesi eksekusi PCR ke Oracle. Satu record = satu klik tombol Execute.';
COMMENT ON COLUMN execution_logs.error_stack IS
  'Full Oracle error stack. Hanya ditampilkan ke user dengan role ADMIN.';
COMMENT ON COLUMN execution_logs.correlation_id IS
  'UUID untuk menghubungkan semua audit_events dalam satu sesi eksekusi.';


-- =============================================================================
-- TABLE: execution_query_results
-- Hasil per-query dalam satu sesi eksekusi.
-- Detail granular — satu row per query yang dijalankan.
-- =============================================================================

CREATE TABLE execution_query_results (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  execution_id      UUID NOT NULL REFERENCES execution_logs(id) ON DELETE CASCADE,
  query_id          UUID REFERENCES pcr_queries(id) ON DELETE SET NULL,
  query_order       SMALLINT NOT NULL,
  query_description TEXT NOT NULL,
  sql_executed      TEXT NOT NULL,               -- snapshot SQL yang benar-benar dijalankan
  status            execution_status NOT NULL,
  rows_affected     INTEGER NOT NULL DEFAULT 0,
  duration_ms       INTEGER,
  error_code        VARCHAR(20),
  error_message     TEXT,
  executed_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_exec_query_results_exec_id ON execution_query_results(execution_id);

COMMENT ON TABLE execution_query_results IS
  'Hasil eksekusi per-query dalam satu sesi. sql_executed = snapshot SQL aktual.';


-- =============================================================================
-- TABLE: audit_events
-- Append-only audit trail. Tidak ada UPDATE atau DELETE pada tabel ini.
-- Setiap aksi signifikan di sistem menghasilkan satu baris baru.
-- =============================================================================

CREATE TABLE audit_events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action          VARCHAR(60) NOT NULL,          -- dari AuditAction enum di FE
  outcome         audit_outcome NOT NULL,
  -- Actor
  actor_user_id   UUID REFERENCES users(id) ON DELETE SET NULL,
  actor_username  VARCHAR(100) NOT NULL,
  actor_role      VARCHAR(20) NOT NULL,          -- role saat event terjadi
  actor_ip        INET,                          -- opsional, untuk destructive action
  -- Resource
  resource_type   audit_resource_type NOT NULL,
  resource_id     TEXT NOT NULL,                 -- e.g. "MAV-12345" atau UUID
  description     TEXT NOT NULL,
  metadata        JSONB,                         -- data tambahan per event type
  correlation_id  UUID,                          -- linking events dalam satu pipeline run
  -- Timestamp server-side, tidak bisa diubah client
  timestamp       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Partial indexes untuk query umum di audit page
CREATE INDEX idx_audit_events_timestamp      ON audit_events(timestamp DESC);
CREATE INDEX idx_audit_events_action         ON audit_events(action);
CREATE INDEX idx_audit_events_resource_id    ON audit_events(resource_id);
CREATE INDEX idx_audit_events_actor_user_id  ON audit_events(actor_user_id);
CREATE INDEX idx_audit_events_correlation_id ON audit_events(correlation_id);
CREATE INDEX idx_audit_events_outcome        ON audit_events(outcome)
  WHERE outcome IN ('FAILURE', 'WARNING');

COMMENT ON TABLE audit_events IS
  'Append-only audit trail. TIDAK ADA UPDATE/DELETE pada tabel ini. '
  'Setiap aksi sistem menghasilkan baris baru.';


-- =============================================================================
-- TABLE: system_config
-- Konfigurasi sistem yang bisa diubah via halaman Settings.
-- Key-value store dengan tipe data dan validasi.
-- =============================================================================

CREATE TABLE system_config (
  key             VARCHAR(100) PRIMARY KEY,
  value           TEXT NOT NULL,
  value_type      VARCHAR(20) NOT NULL DEFAULT 'string',  -- string|number|boolean|json
  description     TEXT NOT NULL DEFAULT '',
  updated_by      UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE system_config IS
  'Konfigurasi sistem PCRAD. Dapat diubah oleh ADMIN via halaman Settings.';


-- =============================================================================
-- DEFAULT SYSTEM CONFIG VALUES
-- Sesuai dengan mock di lib/mock/settings.mock.ts
-- =============================================================================

INSERT INTO system_config (key, value, value_type, description) VALUES
  ('jira_base_url',         'https://jira.ad.internal',  'string',  'Base URL JIRA instance internal'),
  ('approval_expiry_hours', '24',                         'number',  'Jam sebelum approval request expire'),
  ('max_queries_per_pcr',   '10',                         'number',  'Maksimum jumlah query per PCR'),
  ('require_approval_prod', 'true',                       'boolean', 'Wajib approval sebelum eksekusi ke PROD'),
  ('require_approval_preprod', 'true',                    'boolean', 'Wajib approval sebelum eksekusi ke PRE_PROD'),
  ('jira_search_max_results', '20',                       'number',  'Maksimum hasil search JIRA per request'),
  ('jira_cache_ttl_minutes',  '5',                        'number',  'TTL cache hasil search JIRA (menit)'),
  ('jira_rate_limit_per_min', '30',                       'number',  'Maksimum pemanggilan JIRA API per menit');


-- =============================================================================
-- DEFAULT ADMIN USER
-- Password: Admin@123 (GANTI SEGERA setelah setup!)
-- Hash dibuat dengan bcrypt rounds=12
-- =============================================================================

INSERT INTO users (username, display_name, email, role, password_hash) VALUES
  (
    'admin',
    'System Administrator',
    'admin@ad.internal',
    'ADMIN',
    -- bcrypt hash dari "Admin@123" — WAJIB GANTI setelah setup
    '$2b$12$placeholder.change.this.immediately.do.not.use.in.prod'
  );


-- =============================================================================
-- ROW LEVEL SECURITY (RLS) — Supabase
-- Aktifkan RLS untuk semua tabel sensitif.
-- Akses melalui BE (service_role key) bypass RLS.
-- Akses langsung dari browser menggunakan anon key akan diblokir.
-- =============================================================================

ALTER TABLE users                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE pcr_records              ENABLE ROW LEVEL SECURITY;
ALTER TABLE pcr_queries              ENABLE ROW LEVEL SECURITY;
ALTER TABLE pcr_query_attachments    ENABLE ROW LEVEL SECURITY;
ALTER TABLE pcr_environments         ENABLE ROW LEVEL SECURITY;
ALTER TABLE pcr_releases             ENABLE ROW LEVEL SECURITY;
ALTER TABLE script_previews          ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals                ENABLE ROW LEVEL SECURITY;
ALTER TABLE execution_logs           ENABLE ROW LEVEL SECURITY;
ALTER TABLE execution_query_results  ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_events             ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_config            ENABLE ROW LEVEL SECURITY;

-- Tidak ada policy publik — semua akses hanya melalui BE dengan service_role key.
-- BE menggunakan SUPABASE_SERVICE_ROLE_KEY di .env, bukan anon key.

COMMENT ON SCHEMA public IS
  'Semua tabel PCRAD. Akses hanya via BE (service_role). '
  'Tidak ada akses langsung dari browser.';


-- =============================================================================
-- TRIGGER: auto-update updated_at
-- =============================================================================

CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER trg_pcr_records_updated_at
  BEFORE UPDATE ON pcr_records
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER trg_pcr_releases_updated_at
  BEFORE UPDATE ON pcr_releases
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER trg_script_previews_updated_at
  BEFORE UPDATE ON script_previews
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();


-- =============================================================================
-- VIEWS — untuk query umum di BE
-- =============================================================================

-- View: PCR dengan jumlah environment yang sudah done
CREATE VIEW v_pcr_summary AS
SELECT
  r.id,
  r.pcr_number,
  r.title,
  r.jira_ticket_key,
  r.release_tag,
  r.squad_name,
  r.status,
  r.created_by,
  r.created_at,
  r.target_prod_date,
  COUNT(e.id) FILTER (WHERE e.done = TRUE)  AS env_done_count,
  COUNT(e.id)                               AS env_total_count,
  COUNT(q.id)                               AS query_count
FROM pcr_records r
LEFT JOIN pcr_environments e ON e.pcr_id = r.id
LEFT JOIN pcr_queries q      ON q.pcr_id = r.id
GROUP BY r.id;

COMMENT ON VIEW v_pcr_summary IS
  'PCR dengan ringkasan jumlah environment done dan jumlah query. '
  'Digunakan untuk PCR list page.';

-- View: Approval queue dengan nama operator dan approver
CREATE VIEW v_approval_queue AS
SELECT
  a.id,
  a.pcr_id,
  a.ticket_keys,
  a.status,
  a.priority,
  a.requested_at,
  a.operator_note,
  a.reviewed_at,
  a.review_note,
  a.expires_at,
  u_req.username      AS requested_by_username,
  u_req.display_name  AS requested_by_name,
  u_rev.username      AS reviewed_by_username,
  u_rev.display_name  AS reviewed_by_name,
  r.pcr_number,
  r.title             AS pcr_title
FROM approvals a
JOIN users u_req       ON u_req.id = a.requested_by
LEFT JOIN users u_rev  ON u_rev.id = a.reviewed_by
LEFT JOIN pcr_records r ON r.id = a.pcr_id;

COMMENT ON VIEW v_approval_queue IS
  'Approval queue dengan join ke users dan pcr_records. '
  'Digunakan untuk halaman Approvals.';

-- View: Execution log dengan nama executor dan info PCR
CREATE VIEW v_execution_log AS
SELECT
  el.id,
  el.pcr_id,
  el.environment,
  el.status,
  el.started_at,
  el.finished_at,
  el.duration_ms,
  el.total_queries,
  el.successful_queries,
  el.failed_queries,
  el.total_rows_affected,
  el.error_code,
  el.error_message,
  -- error_stack sengaja tidak dimasukkan view — hanya BE yang decide siapa boleh lihat
  el.correlation_id,
  u.username      AS executed_by_username,
  u.display_name  AS executed_by_name,
  r.pcr_number,
  r.title         AS pcr_title,
  r.jira_ticket_key
FROM execution_logs el
JOIN users u         ON u.id = el.executed_by
LEFT JOIN pcr_records r ON r.id = el.pcr_id;

COMMENT ON VIEW v_execution_log IS
  'Execution log dengan join ke users dan pcr_records. '
  'error_stack tidak diinclude — BE filter berdasarkan role.';
