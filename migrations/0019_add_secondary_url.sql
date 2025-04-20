
-- Add secondary_url column and constraints
ALTER TABLE casts ADD COLUMN IF NOT EXISTS secondary_url TEXT;

-- Create unique constraint for title per creator
ALTER TABLE casts ADD CONSTRAINT unique_title_per_creator UNIQUE (creator_id, title);

-- Create unique indexes for URLs
CREATE UNIQUE INDEX IF NOT EXISTS idx_casts_url ON casts(url);
CREATE UNIQUE INDEX IF NOT EXISTS idx_casts_secondary_url ON casts(secondary_url);

-- Add check constraint for URL format
ALTER TABLE casts ADD CONSTRAINT check_url_format 
  CHECK (
    (url ~ '^https://(www\.)?(youtube\.com/watch\?v=|youtu\.be/|tiktok\.com/@.*?/video/)[A-Za-z0-9_-]+' OR
     url ~ '^https://(www\.)?tiktok\.com/@[^/]+/video/\d+')
  );
