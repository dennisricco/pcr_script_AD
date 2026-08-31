CREATE TABLE IF NOT EXISTS bulk_runs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    release_id UUID REFERENCES pcr_releases(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'PENDING', -- PENDING, RUNNING, COMPLETED, FAILED, PARTIAL_FAILED
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bulk_run_tasks (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    bulk_run_id UUID REFERENCES bulk_runs(id) ON DELETE CASCADE,
    squad_id UUID REFERENCES pcr_squads(id) ON DELETE CASCADE,
    pcr_id UUID REFERENCES pcr_records(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'PENDING', -- PENDING, RUNNING, SUCCESS, PARTIAL_FAILED, FAILED
    error_message TEXT,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bulk_run_query_logs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    task_id UUID REFERENCES bulk_run_tasks(id) ON DELETE CASCADE,
    query_index INTEGER NOT NULL,
    query_text TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'PENDING', -- SUCCESS, FAILED
    error_detail TEXT,
    execution_time_ms INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
