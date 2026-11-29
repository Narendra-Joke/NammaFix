CREATE TABLE IF NOT EXISTS complaints (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(32) NOT NULL UNIQUE
        CHECK (reference_id ~ '^NMF-[0-9]{8}-[A-Z0-9]{5}$'),
    description TEXT NOT NULL
        CHECK (length(btrim(description)) >= 4),
    category VARCHAR(32) NOT NULL
        CHECK (category IN ('pothole', 'garbage', 'streetlight', 'water', 'drainage', 'road_damage', 'other')),
    location TEXT NOT NULL
        CHECK (length(btrim(location)) >= 2),
    urgency VARCHAR(16) NOT NULL
        CHECK (urgency IN ('low', 'medium', 'high')),
    status VARCHAR(32) NOT NULL DEFAULT 'saved_locally'
        CHECK (status IN ('saved_locally', 'received', 'in_progress', 'resolved')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS complaints_created_at_idx ON complaints (created_at DESC);
