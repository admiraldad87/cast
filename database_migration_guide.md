# Database Migration Guide for OurCasts

## Overview
This document provides instructions for migrating the OurCasts database to a new Replit instance. Since direct database backup tools aren't functioning in the current environment, we'll rely on the existing migration files and schema definitions.

## Steps for Database Migration

### 1. Set Up PostgreSQL in the New Replit
- Use the Replit Database tool to provision a new PostgreSQL database in your new Replit.
- Make sure the `DATABASE_URL` environment variable is properly set.

### 2. Install Required Dependencies
```bash
npm install
```

### 3. Apply All Migrations
The project already contains migration files in the `/migrations` directory. Apply these migrations in sequential order using Drizzle's migration tools:

```bash
npm run db:migrate
```

If that command doesn't work, you may need to run:

```bash
npx drizzle-kit migrate
```

### 4. Verify Schema
After applying all migrations, verify that the database schema matches the expected structure defined in `shared/schema.ts`.

### 5. Import Essential Data
If you need to import essential data (like default permissions, categories, etc.), run the seed scripts:

```bash
npm run seed
```

Or manually run the seed scripts:

```bash
node scripts/seed-permissions.ts
node scripts/seed-admin-menu.sql
node scripts/add-verification-menu.sql
node scripts/add-achievements-menu.sql
node scripts/add-verification-permissions.sql
```

### 6. Migration Files Order
The migration files should be applied in this order:

1. 0000_slim_sir_ram.sql - Initial schema
2. 0001_sour_captain_america.sql
3. 0002_add_followers_migration.sql
4. 0003_add_creator_followers.sql
5. 0004_add_user_permissions.sql
6. 0005_add_admin_notes.sql
7. 0006_add_creator_admin_fields.sql 
8. 0007_add_scoring_history.sql
9. 0008_add_casts_tracking_columns.sql
10. 0010_update_tutorial_system.sql
11. 0011_add_achievement_system.sql
12. 0012_add_creator_verification.sql
13. 0013_enhance_verification_tracking.sql
14. 0014_add_comment_voting_and_awards.sql
15. 0015_add_tiktok_auth.sql

### 7. Update Environment Variables
Make sure all required environment variables are set in the new Replit:

1. DATABASE_URL - For PostgreSQL connection
2. SESSION_SECRET - For express-session
3. JWT_SECRET - For JWT tokens
4. TIKTOK_CLIENT_ID - For TikTok authentication
5. TIKTOK_CLIENT_SECRET - For TikTok authentication
6. TIKTOK_CALLBACK_URL - For TikTok authentication
7. YOUTUBE_API_KEY - For YouTube API integration
8. TIKTOK_API_KEY - For TikTok API integration

### 8. Verification
After completing the migration, verify the database by:
1. Checking if you can log in with existing credentials
2. Browsing content to ensure all data relationships are correct
3. Testing key functionality like commenting, following, etc.

## Troubleshooting
If you encounter issues during migration:

1. Check for migration errors in the console
2. Verify that environment variables are correctly set
3. Make sure the database URL is valid and accessible
4. Check that all required tables have been created

## Further Assistance
If you need more help, contact the development team with specific error messages and/or review the code documentation in the `/docs` directory.