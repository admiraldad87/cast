#!/bin/bash
# Database Export Script for OurCasts
# This script runs the export process to generate SQL and JSON files

echo "OurCasts Database Export Tool"
echo "============================"
echo

# Setup Node.js environment
if [ ! -d "node_portable" ]; then
  echo "Setting up portable Node.js environment..."
  mkdir -p node_portable
  cd node_portable
  curl -o nodejs.tar.gz https://nodejs.org/dist/v20.12.1/node-v20.12.1-linux-x64.tar.gz
  tar -xzf nodejs.tar.gz
  cd ..
  echo "Node.js setup complete!"
fi

# Export PATH to use our portable Node.js
export PATH="$PWD/node_portable/node-v20.12.1-linux-x64/bin:$PATH"
echo "Using Node.js $(node -v)"

# Create output directory
mkdir -p MIGRATIONDB
mkdir -p MIGRATIONDB/json

# Check if pg module is installed
if [ ! -d "node_modules/pg" ]; then
  echo "Installing required packages..."
  mkdir -p node_modules
  npm install pg dotenv --no-package-lock --prefer-offline
  echo "Packages installed!"
fi

# Run export scripts
echo
echo "Starting SQL export..."
node create-sql-exports.js
echo

echo "Starting JSON export..."
node export-db-to-json.js
echo

# Create a combined package
echo "Creating migration archive..."
tar -czf ourcasts_db_backup.sql.gz MIGRATIONDB/
echo "Archive created: ourcasts_db_backup.sql.gz"

echo
echo "Export process complete!"
echo "Files are available in:"
echo "- MIGRATIONDB/ (SQL files)"
echo "- MIGRATIONDB/json/ (JSON files)"
echo "- ourcasts_db_backup.sql.gz (Combined archive)"
echo
echo "Use the migration guide to import this data to your new environment."