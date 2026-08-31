-- =============================================================================
-- Migration: Add Squad to PCR Records and View
-- =============================================================================

-- 1. Add squad_name to pcr_records
ALTER TABLE pcr_records 
ADD COLUMN IF NOT EXISTS squad_name VARCHAR(100);

-- 2. Recreate the view v_pcr_summary to include squad_name
DROP VIEW IF EXISTS v_pcr_summary;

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
  'PCR dengan ringkasan jumlah environment done dan jumlah query. Termasuk squad_name.';
