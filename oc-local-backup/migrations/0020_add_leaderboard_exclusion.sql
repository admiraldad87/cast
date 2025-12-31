-- Add exclude_from_leaderboard column to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS exclude_from_leaderboard BOOLEAN NOT NULL DEFAULT FALSE;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_exclude_from_leaderboard 
ON users(exclude_from_leaderboard) 
WHERE exclude_from_leaderboard = TRUE;