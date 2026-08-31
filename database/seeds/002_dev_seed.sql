-- =============================================================================
-- PCRAD — Development Seed Data
-- Jalankan SETELAH 001_initial_schema.sql
-- JANGAN jalankan di production
-- =============================================================================

-- Hapus data lama dulu (safe re-run)
DELETE FROM execution_query_results;
DELETE FROM execution_logs;
DELETE FROM approvals;
DELETE FROM pcr_environments;
DELETE FROM pcr_queries;
DELETE FROM pcr_query_attachments;
DELETE FROM pcr_records;
DELETE FROM pcr_releases;
DELETE FROM audit_events;
DELETE FROM system_config;
DELETE FROM users;


-- =============================================================================
-- USERS
-- 3 user saja: admin internal, dennisricco, goldy
-- =============================================================================

INSERT INTO users (id, username, display_name, email, role, password_hash) VALUES
  (
    'a0000000-0000-0000-0000-000000000001',
    'admin',
    'System Administrator',
    'admin@ad.internal',
    'ADMIN',
    '$2b$12$K61zJZxx6UXpLVR.B5GpW.ccj6mpy/iugHGZfoDwu8ZUXhpFAthza'  -- Admin@123
  ),
  (
    'a0000000-0000-0000-0000-000000000002',
    'dennisricco',
    'Dennis Riccoh',
    'dennis.ricco@ad.internal',
    'OPERATOR',
    '$2b$12$PbITzTS.bNiZmPAfnYAJo.WS0dE8sMwqbSAZw21mt6GyRgyDRB65u'  -- Dennis@123
  ),
  (
    'a0000000-0000-0000-0000-000000000003',
    'goldy',
    'Goldy Widiyanto',
    'goldy.widiyanto@ad.internal',
    'APPROVER',
    '$2b$12$BSn2DyoCNzomLJif4IDuUOE48fUOOf4xcKVG7K0TGYj8Qqd.b3/ti'  -- Goldy@123
  );


-- =============================================================================
-- SYSTEM CONFIG (default values)
-- =============================================================================

INSERT INTO system_config (key, value, value_type, description) VALUES
  ('jira_base_url',            'https://jira.ad.internal', 'string',  'Base URL JIRA instance internal'),
  ('approval_expiry_hours',    '24',                        'number',  'Jam sebelum approval request expire'),
  ('max_queries_per_pcr',      '10',                        'number',  'Maksimum jumlah query per PCR'),
  ('require_approval_prod',    'true',                      'boolean', 'Wajib approval sebelum eksekusi ke PROD'),
  ('require_approval_preprod', 'true',                      'boolean', 'Wajib approval sebelum eksekusi ke PRE_PROD'),
  ('jira_search_max_results',  '20',                        'number',  'Maksimum hasil search JIRA per request'),
  ('jira_cache_ttl_minutes',   '5',                         'number',  'TTL cache hasil search JIRA (menit)'),
  ('jira_rate_limit_per_min',  '30',                        'number',  'Maksimum pemanggilan JIRA API per menit');
