
ALTER TABLE "creators" ADD COLUMN IF NOT EXISTS "followers" integer DEFAULT 0;
