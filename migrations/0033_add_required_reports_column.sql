-- 0033_add_required_reports_column.sql
-- Add required_reports column to creek_report_badges if missing
BEGIN;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='creek_report_badges' AND column_name='required_reports'
    ) THEN
        ALTER TABLE creek_report_badges ADD COLUMN required_reports integer DEFAULT 0;
    END IF;
END$$;

COMMIT;
