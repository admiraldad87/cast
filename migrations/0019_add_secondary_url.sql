
-- Add secondary_url column to casts table
ALTER TABLE casts ADD COLUMN IF NOT EXISTS secondary_url TEXT;

-- Create index for faster lookups on secondary_url
CREATE INDEX IF NOT EXISTS idx_casts_secondary_url ON casts(secondary_url);
