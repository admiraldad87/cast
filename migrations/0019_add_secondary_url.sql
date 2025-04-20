
-- Add secondary URL column
ALTER TABLE casts ADD COLUMN secondary_url TEXT;

-- Add index for faster lookups
CREATE INDEX idx_casts_secondary_url ON casts(secondary_url);
