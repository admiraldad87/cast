-- Migration: ensure users.id has a proper sequence/default
-- Safe to run multiple times; will create sequence if missing and set default.
BEGIN;

-- create sequence if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relkind = 'S' AND c.relname = 'users_id_seq'
  ) THEN
    CREATE SEQUENCE users_id_seq;
  END IF;
END$$;

-- set sequence to current max(id) so nextval yields max+1
SELECT setval('users_id_seq', COALESCE((SELECT MAX(id) FROM users), 1), true);

-- attach default to users.id
ALTER TABLE users ALTER COLUMN id SET DEFAULT nextval('users_id_seq');

-- mark sequence ownership
ALTER SEQUENCE users_id_seq OWNED BY users.id;

COMMIT;

-- Note: if your `users.id` column is UUID, this migration is not applicable.