-- Add social login fields to users table
ALTER TABLE users
ADD COLUMN tiktok_id TEXT UNIQUE,
ADD COLUMN tiktok_username TEXT,
ADD COLUMN tiktok_access_token TEXT,
ADD COLUMN tiktok_refresh_token TEXT,
ADD COLUMN tiktok_token_expiry TIMESTAMP,
ADD COLUMN youtube_id TEXT UNIQUE,
ADD COLUMN youtube_username TEXT,
ADD COLUMN youtube_access_token TEXT,
ADD COLUMN youtube_refresh_token TEXT,
ADD COLUMN youtube_token_expiry TIMESTAMP;