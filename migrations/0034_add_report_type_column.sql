-- 0034_add_report_type_column.sql
-- Add report_type column to creek_report_badges if missing
BEGIN;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='creek_report_badges' AND column_name='report_type'
    ) THEN
        ALTER TABLE creek_report_badges ADD COLUMN report_type text DEFAULT 'generic';
    END IF;
END$$;

COMMIT;
