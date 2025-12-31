-- Create creator verification requests table
CREATE TABLE IF NOT EXISTS "creator_verification_requests" (
  "id" SERIAL PRIMARY KEY,
  "user_id" INTEGER NOT NULL REFERENCES "users" ("id") ON DELETE CASCADE,
  "creator_id" INTEGER NOT NULL REFERENCES "creators" ("id") ON DELETE CASCADE,
  "verification_code" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "social_media_links" JSON NOT NULL DEFAULT '{}',
  "admin_notes" TEXT,
  "verified_at" TIMESTAMP,
  "rejected_at" TIMESTAMP,
  "created_at" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Add verified and verification_date fields to creators table
ALTER TABLE "creators" 
  ADD COLUMN IF NOT EXISTS "verified" BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS "verification_date" TIMESTAMP,
  ADD COLUMN IF NOT EXISTS "verified_by" INTEGER REFERENCES "users" ("id");

-- Add index for faster lookup
CREATE INDEX IF NOT EXISTS "creator_verification_requests_user_id_idx" ON "creator_verification_requests" ("user_id");
CREATE INDEX IF NOT EXISTS "creator_verification_requests_creator_id_idx" ON "creator_verification_requests" ("creator_id");
CREATE INDEX IF NOT EXISTS "creator_verification_requests_status_idx" ON "creator_verification_requests" ("status");