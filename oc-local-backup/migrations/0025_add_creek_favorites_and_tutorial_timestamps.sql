-- Ensure creek favorites table exists for accurate admin metrics
CREATE TABLE IF NOT EXISTS creek_favorites (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  creek_id INTEGER NOT NULL REFERENCES creeks(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enforce single favorite per user/creek pair
CREATE UNIQUE INDEX IF NOT EXISTS creek_favorites_user_creek_idx
  ON creek_favorites(user_id, creek_id);

-- Guarantee tutorials include timestamp columns used by admin dashboard
ALTER TABLE tutorials
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Backfill any NULL values so analytics queries return consistent data
UPDATE tutorials
SET
  created_at = COALESCE(created_at, NOW()),
  updated_at = COALESCE(updated_at, NOW())
WHERE
  created_at IS NULL
  OR updated_at IS NULL;
