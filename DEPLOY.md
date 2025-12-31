Deployment checklist — prepare DB and start server

Goal: make the repository and database ready to unpack on a live host and start without manual schema edits.

1) Restore the database on the target Postgres host

- On your live host, create the database and restore the dump you will bring:

  psql -h <HOST> -U <USER> -c "CREATE DATABASE ourcasts;"
  psql -h <HOST> -U <USER> -d ourcasts -f full-backup-2025-12-07.sql

  Or, if you have `MIGRATIONDB/complete_export.sql`:

  psql -h <HOST> -U <USER> -d ourcasts -f MIGRATIONDB/complete_export.sql

2) Apply our idempotent migrations shipped in `migrations/` (safe to run multiple times)

  # Using DATABASE_URL env var
  export DATABASE_URL=postgres://<USER>:<PASS>@<HOST>:5432/ourcasts
  psql "$DATABASE_URL" -f migrations/0030_fix_users_id_sequence.sql
  psql "$DATABASE_URL" -f migrations/0031_ensure_missing_tables_and_columns.sql

  # Optionally run any later migrations you add
  for f in migrations/*.sql; do psql "$DATABASE_URL" -f "$f"; done

3) Environment variables

- Set these in your hosting environment (example):
  - DATABASE_URL=postgres://<USER>:<PASS>@<HOST>:5432/ourcasts
  - NODE_ENV=production
  - PORT=5000
  - JWT_SECRET=<a-strong-secret>
  - SENDGRID_API_KEY, TWILIO_* etc as needed for production features

4) Files & build

- On your local machine, create a tar.gz of the project (exclude local node_modules):
  tar -czf ourcasts.tar.gz --exclude=node_modules --exclude=.env .

- Upload and unpack on the server, then install dependencies and build:
  npm ci --production
  npm run build:production

5) Start server

  NODE_ENV=production DATABASE_URL="$DATABASE_URL" PORT=5000 node dist/index.js

6) Post-deploy checks

- Visit /admin and verify the testing reports dashboard.
- Run `node scripts/report-bug-stats.cjs` on the host to verify DB aggregates.

Notes & safety

- The shipped `migrations/0031_...sql` is a safety net for missing tables/columns but is not a substitute for a full migration history. Prefer restoring a canonical DB dump or running the project's full migration set before relying on production traffic.
- Remove or rotate dev accounts (e.g., `dev-admin-agent`) and dev JWT helpers before exposing to public traffic.

If you want, I can also add a small script `scripts/apply-migrations.sh` to run the ordered migrations automatically on the host.
