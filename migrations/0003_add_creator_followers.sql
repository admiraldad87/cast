
-- Create creator_followers table
CREATE TABLE IF NOT EXISTS creator_followers (
  id SERIAL PRIMARY KEY,
  creator_id INTEGER NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
  follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(creator_id, follower_id)
);

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS creator_followers_creator_id_idx ON creator_followers(creator_id);
CREATE INDEX IF NOT EXISTS creator_followers_follower_id_idx ON creator_followers(follower_id);
