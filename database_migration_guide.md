# OurCasts Database Migration Guide

This guide explains how to export your existing OurCasts database and import it into a new Replit environment.

## Prerequisites

- Access to your original Replit with the OurCasts database
- A new Replit with PostgreSQL database enabled
- Node.js 20 or higher installed in the new Replit

## Step 1: Export Database from Original Replit

In the original Replit environment, follow these steps:

1. Ensure the database is running and accessible
2. Run one of the export scripts:

### Option A: Export to SQL (Recommended)

Run the SQL export script:

```bash
export PATH="$PWD/node_portable/node-v20.12.1-linux-x64/bin:$PATH"
npm install pg dotenv
node create-sql-exports.js
```

This will create SQL files in the `MIGRATIONDB/` directory.

### Option B: Export to JSON

Run the JSON export script:

```bash
export PATH="$PWD/node_portable/node-v20.12.1-linux-x64/bin:$PATH"
npm install pg dotenv
node export-db-to-json.js
```

This will create JSON files in the `MIGRATIONDB/json/` directory.

## Step 2: Download Export Files

1. Use Replit's file system interface to download the entire `MIGRATIONDB` directory
2. Alternatively, create a compressed archive:

```bash
tar -czvf ourcasts-database-export.tar.gz MIGRATIONDB/
```

## Step 3: Configure New Replit Environment

In your new Replit environment:

1. Ensure your PostgreSQL database is running and accessible
2. Create a proper `.env` file with the DATABASE_URL variable:

```
DATABASE_URL=postgresql://postgres:password@localhost:5432/postgres
```

3. Upload the migration files to the new Replit environment

## Step 4: Run Drizzle Migrations

Before importing data, ensure the database schema exists:

```bash
npm run db:push
```

This runs all migrations to create the necessary tables and relationships.

## Step 5: Import Data

Depending on your export method, choose one of the following:

### Option A: Import from SQL

```bash
cd MIGRATIONDB
psql $DATABASE_URL -f complete_export.sql
```

### Option B: Import from JSON

```bash
npm install pg dotenv
node import-json-to-db.js
```

## Step 6: Verify Import

Run the verification script to confirm the import was successful:

```bash
node scripts/verify-database.js
```

This will check:
- All expected tables exist
- Record counts for each table
- Key relationships are valid

## Troubleshooting

### Import Errors

If you encounter errors during import:

1. Check if the schema is correctly created with `\dt` in psql
2. Try importing tables individually if the full import fails
3. Review error messages for specific constraints or data type issues

### Orphaned Records

If the verification shows orphaned records, you may need to:

1. Fix the data manually
2. Consider a partial import of only essential data

## Data Safety

Before performing any database operations:

1. Always make multiple backups
2. Test imports in a development environment first
3. Keep the original Replit running until migration is confirmed successful