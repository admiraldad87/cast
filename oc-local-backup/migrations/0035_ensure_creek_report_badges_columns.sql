-- 0035_ensure_creek_report_badges_columns.sql
-- Ensure creek_report_badges has all columns expected by code
BEGIN;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='creek_report_badges' AND column_name='image_url'
    ) THEN
        ALTER TABLE creek_report_badges ADD COLUMN image_url text;
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='creek_report_badges' AND column_name='required_reports'
    ) THEN
        ALTER TABLE creek_report_badges ADD COLUMN required_reports integer DEFAULT 0;
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='creek_report_badges' AND column_name='report_type'
    ) THEN
        ALTER TABLE creek_report_badges ADD COLUMN report_type text DEFAULT 'total';
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='creek_report_badges' AND column_name='bass_coins_reward'
    ) THEN
        ALTER TABLE creek_report_badges ADD COLUMN bass_coins_reward integer DEFAULT 0;
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='creek_report_badges' AND column_name='is_active'
    ) THEN
        ALTER TABLE creek_report_badges ADD COLUMN is_active boolean DEFAULT true;
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='creek_report_badges' AND column_name='created_at'
    ) THEN
        ALTER TABLE creek_report_badges ADD COLUMN created_at timestamp DEFAULT now();
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='creek_report_badges' AND column_name='updated_at'
    ) THEN
        ALTER TABLE creek_report_badges ADD COLUMN updated_at timestamp;
    END IF;
END$$;

COMMIT;
