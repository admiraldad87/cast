-- Add TikTok authentication fields to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS tiktok_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS tiktok_username VARCHAR(255),
ADD COLUMN IF NOT EXISTS tiktok_access_token VARCHAR(1000),
ADD COLUMN IF NOT EXISTS tiktok_refresh_token VARCHAR(1000),
ADD COLUMN IF NOT EXISTS tiktok_verified BOOLEAN DEFAULT FALSE;

-- Add a notification type for TikTok verification
ALTER TABLE notifications 
ALTER COLUMN type TYPE VARCHAR(255);

-- Modify the type column to allow more notification types
ALTER TABLE notifications
DROP CONSTRAINT IF EXISTS notifications_type_check;

ALTER TABLE notifications
ADD CONSTRAINT notifications_type_check 
CHECK (type IN ('collection_follow', 'bass_coins', 'system', 'creator_follow', 'creator_verification', 'tiktok_verification', 'achievement'));
