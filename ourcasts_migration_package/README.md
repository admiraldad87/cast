# OurCasts Migration Package

This package contains the essential files needed to migrate the OurCasts application to a new Replit environment.

## Contents

- `migrations/`: Database migration files
- `shared/`: Shared schema definitions
- `scripts/`: Utility scripts
- `drizzle.config.ts`: Drizzle ORM configuration
- `create-sql-exports.js`: SQL export script
- `export-db-to-json.js`: JSON export script
- `import-json-to-db.js`: JSON import script

## Migration Instructions

Please refer to the following guides:

1. `database_migration_guide.md`: How to export and import database data
2. `migration_config_guide.md`: How to configure the new Replit environment

## Required Environment Variables

```
DATABASE_URL=postgresql://postgres:password@localhost:5432/postgres
NODE_ENV=development
PORT=3000
YOUTUBE_API_KEY=<your-youtube-api-key>
TIKTOK_CLIENT_ID=<your-tiktok-client-id>
TIKTOK_CLIENT_SECRET=<your-tiktok-client-secret>
TIKTOK_CALLBACK_URL=<your-tiktok-callback-url>
```
