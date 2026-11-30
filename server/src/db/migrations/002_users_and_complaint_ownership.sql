CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  username VARCHAR(30) NOT NULL UNIQUE
    CHECK (username ~ '^[a-z0-9_]{3,30}$'),
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE complaints ADD COLUMN IF NOT EXISTS user_id BIGINT;
DO $$ BEGIN
  ALTER TABLE complaints ADD CONSTRAINT complaints_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS complaints_user_created_at_idx ON complaints (user_id, created_at DESC);
