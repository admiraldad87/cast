#!/usr/bin/env bash
# Fresh install helper for production
set -euo pipefail

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL must be set. Example: export DATABASE_URL='postgres://user:pass@host:5432/ourcasts'"
  exit 1
fi

echo "Running production fresh install..."

echo "Applying migrations..."
node ./scripts/apply-migrations.cjs

echo "If you have a production SQL dump, restore it now (optional). Example:"
echo "psql \"$DATABASE_URL\" -f /path/to/your/dump.sql"

echo "Done. Please set environment variables and start the app as documented in DEPLOY.md"
