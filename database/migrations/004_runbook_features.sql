-- =============================================================================
-- Migration: Runbook Features (Squads, Sequence, and Relational Assignment)
-- =============================================================================

-- 1. Create pcr_squads table
CREATE TABLE pcr_squads (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            VARCHAR(100) NOT NULL UNIQUE,
  description     TEXT NOT NULL DEFAULT '',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Modify pcr_records
-- We drop the denormalized string columns and add the new foreign keys and sequence.
-- Note: release_id already exists from 001_initial_schema.sql.

-- Drop view first because it depends on release_tag
DROP VIEW IF EXISTS v_pcr_summary;

ALTER TABLE pcr_records
DROP COLUMN IF EXISTS release_tag,
DROP COLUMN IF EXISTS squad_name,
ADD COLUMN IF NOT EXISTS squad_id UUID REFERENCES pcr_squads(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS release_order_index INTEGER;

-- Create indexes for the new relationships
CREATE INDEX idx_pcr_records_squad_id ON pcr_records(squad_id);
CREATE INDEX idx_pcr_records_release_order ON pcr_records(release_id, release_order_index);

-- 3. Update v_pcr_summary to JOIN with the relational tables

CREATE VIEW v_pcr_summary AS
SELECT
  r.id,
  r.pcr_number,
  r.title,
  r.jira_ticket_key,
  rel.release_tag,
  sq.name AS squad_name,
  r.status,
  r.created_by,
  r.created_at,
  r.target_prod_date,
  COUNT(e.id) FILTER (WHERE e.done = TRUE)  AS env_done_count,
  COUNT(e.id)                               AS env_total_count,
  COUNT(q.id)                               AS query_count
FROM pcr_records r
LEFT JOIN pcr_releases rel   ON r.release_id = rel.id
LEFT JOIN pcr_squads sq      ON r.squad_id = sq.id
LEFT JOIN pcr_environments e ON e.pcr_id = r.id
LEFT JOIN pcr_queries q      ON q.pcr_id = r.id
GROUP BY r.id, rel.release_tag, sq.name;

COMMENT ON VIEW v_pcr_summary IS
  'PCR summary with relational release and squad details.';
