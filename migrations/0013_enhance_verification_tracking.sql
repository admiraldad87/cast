-- Migration 0013: Enhance verification tracking system
-- Add fields to track IP addresses, attempt counts, and verification success data

-- Step 1: Add new columns to creator_verification_requests
ALTER TABLE "creator_verification_requests" 
  ADD COLUMN IF NOT EXISTS "ip_address" VARCHAR(255),
  ADD COLUMN IF NOT EXISTS "user_agent" TEXT,
  ADD COLUMN IF NOT EXISTS "geo_location" JSONB,
  ADD COLUMN IF NOT EXISTS "verification_data" JSONB,
  ADD COLUMN IF NOT EXISTS "attempt_count" INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "last_attempt_at" TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS "verified_at" TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS "expired_at" TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS "failure_reason" TEXT;

-- Step 2: Create a function to automatically set expired_at date for new requests
CREATE OR REPLACE FUNCTION set_verification_expiration() 
RETURNS TRIGGER AS $$
BEGIN
  -- Set expiration date 10 days from creation
  NEW.expired_at := NEW.created_at + INTERVAL '10 days';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 3: Create trigger to automatically set expiration date on new verification requests
DROP TRIGGER IF EXISTS set_verification_expiration_trigger ON "creator_verification_requests";
CREATE TRIGGER set_verification_expiration_trigger
BEFORE INSERT ON "creator_verification_requests"
FOR EACH ROW
EXECUTE FUNCTION set_verification_expiration();

-- Step 4: Create function to check for and expire old verification requests
CREATE OR REPLACE FUNCTION expire_verification_requests() 
RETURNS INTEGER AS $$
DECLARE
  expired_count INTEGER;
BEGIN
  -- Update pending verification requests that have passed their expiration date
  UPDATE "creator_verification_requests"
  SET 
    status = 'expired',
    admin_notes = COALESCE(admin_notes, '') || E'\nAutomatically expired after 10 days'
  WHERE 
    status = 'pending' 
    AND expired_at < NOW();
    
  GET DIAGNOSTICS expired_count = ROW_COUNT;
  RETURN expired_count;
END;
$$ LANGUAGE plpgsql;

-- Step 5: Add scheduled job to run expiration check daily (requires pg_cron extension)
-- This is commented out as it requires pg_cron extension which may not be available
-- Uncomment if pg_cron is available in your environment

-- SELECT cron.schedule('0 0 * * *', $$SELECT expire_verification_requests()$$);

-- Step 6: Create an index for faster status queries
CREATE INDEX IF NOT EXISTS idx_creator_verification_status ON "creator_verification_requests" (status);

-- Step 7: Create an index for faster expiration date queries
CREATE INDEX IF NOT EXISTS idx_creator_verification_expired_at ON "creator_verification_requests" (expired_at) 
WHERE status = 'pending';

-- Step 8: Add platform-specific verification flags to creators table
ALTER TABLE "creators" 
  ADD COLUMN IF NOT EXISTS "tiktok_verified" BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS "youtube_verified" BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS "instagram_verified" BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS "facebook_verified" BOOLEAN DEFAULT FALSE;

-- Step 9: For security tracking, add manually approved tracking
ALTER TABLE "creator_verification_requests" 
  ADD COLUMN IF NOT EXISTS "admin_approved_by" INTEGER REFERENCES "users"(id),
  ADD COLUMN IF NOT EXISTS "admin_approved_at" TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS "admin_rejected_by" INTEGER REFERENCES "users"(id),
  ADD COLUMN IF NOT EXISTS "admin_rejected_at" TIMESTAMP WITH TIME ZONE;