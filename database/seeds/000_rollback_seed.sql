-- =============================================================================
-- PCRAD — Rollback Seed
-- Menghapus semua data yang diinsert oleh seed sebelumnya.
-- Urutan DELETE penting — ikuti FK dependency dari bawah ke atas.
-- Jalankan di: Supabase Dashboard → SQL Editor
-- JANGAN jalankan di production
-- =============================================================================

DELETE FROM execution_query_results;
DELETE FROM execution_logs;
DELETE FROM approvals;
DELETE FROM pcr_environments;
DELETE FROM pcr_queries;
DELETE FROM pcr_query_attachments;
DELETE FROM pcr_records;
DELETE FROM pcr_releases;
DELETE FROM script_previews;
DELETE FROM audit_events;
DELETE FROM system_config;
DELETE FROM users;
