-- 0032_add_missing_columns_and_fix_types.sql
-- Idempotent migration: add commonly-missing columns used by dev runtime
BEGIN;

-- Add county_name to counties table (if absent)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='counties' AND column_name='county_name'
    ) THEN
        ALTER TABLE counties ADD COLUMN county_name text;
    END IF;
END$$;

-- Add image_url to creek_report_badges (if absent)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='creek_report_badges' AND column_name='image_url'
    ) THEN
        ALTER TABLE creek_report_badges ADD COLUMN image_url text;
    END IF;
END$$;

-- Add county_name to creeks table if code expects it there
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='creeks' AND column_name='county_name'
    ) THEN
        ALTER TABLE creeks ADD COLUMN county_name text;
    END IF;
END$$;

COMMIT;
