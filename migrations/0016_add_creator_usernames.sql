-- Run this migration to add usernames to the creators table
-- First, ensure the username column exists
DO $$ 
BEGIN 
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_name = 'creators' AND column_name = 'username'
  ) THEN
    ALTER TABLE creators ADD COLUMN username TEXT UNIQUE;
  END IF;
END $$;

-- Generate usernames for creators that don't have them yet
UPDATE creators
SET username = LOWER(REGEXP_REPLACE(creator_channel_name, '[^a-zA-Z0-9]', '', 'g'))
WHERE username IS NULL;

-- For any duplicate usernames, add a number to make them unique
WITH duplicate_usernames AS (
  SELECT username, COUNT(*) as count
  FROM creators
  GROUP BY username
  HAVING COUNT(*) > 1
),
username_with_rownum AS (
  SELECT 
    c.id, 
    c.username,
    ROW_NUMBER() OVER (PARTITION BY c.username ORDER BY c.id) as row_num
  FROM creators c
  JOIN duplicate_usernames du ON c.username = du.username
)
UPDATE creators c
SET username = c.username || uwr.row_num
FROM username_with_rownum uwr
WHERE c.id = uwr.id AND uwr.row_num > 1;

-- Add a not null constraint to username column
ALTER TABLE creators 
ALTER COLUMN username SET NOT NULL;