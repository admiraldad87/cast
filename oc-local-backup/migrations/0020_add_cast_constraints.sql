
-- Add unique constraint for title per creator
ALTER TABLE casts ADD CONSTRAINT unique_title_per_creator UNIQUE (creator_id, title);

-- Add check constraint for URL format
ALTER TABLE casts ADD CONSTRAINT check_url_format 
  CHECK (
    (url ~ '^https://(www\.)?(youtube\.com/watch\?v=|youtu\.be/|tiktok\.com/@.*?/video/)[A-Za-z0-9_-]+' OR
     url ~ '^https://(www\.)?tiktok\.com/@[^/]+/video/\d+')
  );
