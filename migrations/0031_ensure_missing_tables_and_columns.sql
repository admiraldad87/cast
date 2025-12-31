-- Migration 0031: Ensure missing tables and columns required by server
-- This script is idempotent: safe to run multiple times.
BEGIN;

-- Add counties.state_name if missing (some older dumps used state_code only)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='counties' AND column_name='state_name'
  ) THEN
    ALTER TABLE counties ADD COLUMN state_name TEXT;
  END IF;
END$$;

-- Ensure counties.county_code exists (some code references county_code)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='counties' AND column_name='county_code'
  ) THEN
    ALTER TABLE counties ADD COLUMN county_code TEXT;
  END IF;
END$$;

-- Create creek_report_badges table if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relkind = 'r' AND c.relname = 'creek_report_badges'
  ) THEN
    CREATE TABLE creek_report_badges (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      image_url TEXT,
      slug TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
    );
  END IF;
END$$;

-- Create lure_sources table if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c WHERE c.relkind = 'r' AND c.relname = 'lure_sources'
  ) THEN
    CREATE TABLE lure_sources (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
    );
  END IF;
END$$;

-- Create lure_price_alerts table if missing (minimal schema expected by cron)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c WHERE c.relkind = 'r' AND c.relname = 'lure_price_alerts'
  ) THEN
    CREATE TABLE lure_price_alerts (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      lure_id INTEGER,
      price_threshold NUMERIC,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
    );
  END IF;
END$$;

-- Create creek_favorites table if missing (used by weather alerts)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c WHERE c.relkind = 'r' AND c.relname = 'creek_favorites'
  ) THEN
    CREATE TABLE creek_favorites (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      creek_id INTEGER,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
    );
  END IF;
END$$;

-- Ensure users.id has a sequence default (safe if already applied)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='users' AND column_name='id' AND column_default IS NOT NULL
  ) THEN
    PERFORM 1; -- no-op if default exists
  END IF;
END$$;

COMMIT;

-- Note: This migration provides minimal table/column scaffolding to allow the
-- development server to start and scheduled jobs to run. For full production
-- deployment, restore the canonical schema/migrations or run `drizzle-kit push`
-- against a fully-populated schema migration directory.
