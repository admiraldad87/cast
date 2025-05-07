# Emergency Google Authentication Fix

## Problem

The Google authentication on the production server is failing with the error:
```
{"message":"Failed to create user: there is no parameter $1"}
```

This is due to missing `role` column in the SQL query in the Google authentication handler.

## Quick Fix Options

This package includes **three different ways** to fix the issue, from fastest to most comprehensive:

### Option 1: Direct SQL Patch (Fastest, No Downtime)

1. Connect to the production database and run the `emergency-fix.sql` script:
   ```bash
   psql $DATABASE_URL < emergency-fix.sql
   ```

   This adds the missing columns, creates SQL functions that bypass the problematic code, and requires no server restart.

### Option 2: Run Node.js Fix Script (Fast, No Code Deployment)

1. Upload `fix-google-auth-direct.js` to the production server
2. Run it with:
   ```bash
   NODE_ENV=production node fix-google-auth-direct.js
   ```

   This creates helper functions in the database that will be used instead of the broken code paths.

### Option 3: Full Fix with Code Deployment (Most Comprehensive)

1. Run the automated fix script first:
   ```bash
   NODE_ENV=production node deploy-google-auth-fix.js
   ```

2. Deploy the updated code files:
   - `server/db.ts`
   - `server/storage.ts`
   - `server/auth/google-auth-fixed.ts`

3. Restart the application server

## Verifying the Fix

You can verify the fix is working by:

1. Checking the logs from the fix scripts:
   - `google-auth-direct-fix.log`
   - `google-auth-fix.log`

2. Query the debug view to see Google users:
   ```sql
   SELECT * FROM google_users_view;
   ```

3. Test Google login directly on the production site

## Which Option to Choose?

- If you need an **immediate fix** without any downtime, use Option 1 (SQL script)
- If you want a **solid fix** without needing to deploy code, use Option 2 (Node.js script)
- For a **complete, permanent fix**, use Option 3 (full deployment)

For further assistance, contact the development team.