-- Add views and click_throughs columns to casts table
ALTER TABLE casts ADD COLUMN IF NOT EXISTS views INTEGER DEFAULT 0;
ALTER TABLE casts ADD COLUMN IF NOT EXISTS click_throughs INTEGER DEFAULT 0;