# OurCasts Database Export

This directory contains SQL export files for the OurCasts database.

## Files
- `complete_export.sql`: Combined SQL file with all tables
- Individual table files (e.g., `users.sql`, `creators.sql`, etc.)

## Import Instructions

### Option 1: Import the complete database
Run the complete SQL file:
```
psql -d your_database_name -f MIGRATIONDB/complete_export.sql
```

### Option 2: Import specific tables
Run individual SQL files:
```
psql -d your_database_name -f MIGRATIONDB/users.sql
psql -d your_database_name -f MIGRATIONDB/creators.sql
# etc.
```

## Notes
- The SQL files include TRUNCATE statements that will clear existing data
- Triggers are temporarily disabled during import to avoid conflicts
- Foreign key constraints may need to be addressed based on your import order
