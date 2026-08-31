-- =============================================================================
-- Migration: Add pcr_variables table for token replacement
-- =============================================================================

CREATE TABLE IF NOT EXISTS pcr_variables (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key         VARCHAR(100) NOT NULL,    -- e.g. "API_URL" (tanpa tanda '@')
  environment pcr_environment NOT NULL, -- "TEST_1", "PRE_PROD", etc.
  value       TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(key, environment)
);

COMMENT ON TABLE pcr_variables IS
  'Penyimpanan nilai variabel environment. Token seperti @API_URL@ di query akan direplace dengan value dari sini sesuai environment tujuan eksekusi.';
