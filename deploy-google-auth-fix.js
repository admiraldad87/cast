/**
 * PRODUCTION DEPLOYMENT SCRIPT - COMPREHENSIVE FIX WITH ROLE SUPPORT
 * 
 * This script fixes ALL Google authentication issues in the live environment by:
 * 1. Adding ALL missing columns to the users table (updated_at, role, etc.)
 * 2. Creating helper functions for safer user updates
 * 3. Modifying any Google-authenticated user records to ensure compatibility
 * 4. Special handling for the 'role' column that was causing errors
 * 
 * This script is designed to be run directly on the production server.
 * No arguments needed - just run with Node.js.
 * 
 * IMPORTANT: This script handles the "column does not exist" errors including both
 * the original "updated_at" column issue and the new "role" column issue that was
 * causing the "Failed to create user: there is no parameter $1" error.
 */

const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

// Create a log file for tracking fixes
const LOG_FILE = path.join(process.cwd(), 'google-auth-fix.log');

// Log both to console and file
function log(message) {
  const timestamp = new Date().toISOString();
  const logEntry = `[${timestamp}] ${message}\n`;
  
  console.log(message);
  
  try {
    fs.appendFileSync(LOG_FILE, logEntry);
  } catch (error) {
    console.error(`Error writing to log file: ${error.message}`);
  }
}

// Connect to database using DATABASE_URL environment variable
async function fixGoogleAuth() {
  log('Starting Google authentication fix process...');
  
  if (!process.env.DATABASE_URL) {
    log('ERROR: DATABASE_URL environment variable is not set');
    return false;
  }
  
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: {
      rejectUnauthorized: false // Required for production database connections
    }
  });
  
  try {
    // Connect to the database
    log('Connecting to database...');
    await client.connect();
    log('Successfully connected to database');
    
    // 1. Check if all required columns exist in users table
    log('Checking for all required columns in users table...');
    
    // Define all the columns that should be in the users table
    // based on your schema.ts file
    const requiredColumns = [
      { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', default: 'NOW()' },
      { name: 'role', type: 'TEXT', default: "'user'" },
      { name: 'first_collection_bonus_received', type: 'BOOLEAN', default: 'false' },
      { name: 'phone_number', type: 'TEXT', default: 'NULL' },
      { name: 'phone_verified', type: 'BOOLEAN', default: 'false' },
      { name: 'tiktok_id', type: 'TEXT', default: 'NULL' },
      { name: 'tiktok_username', type: 'TEXT', default: 'NULL' },
      { name: 'tiktok_access_token', type: 'TEXT', default: 'NULL' },
      { name: 'tiktok_refresh_token', type: 'TEXT', default: 'NULL' },
      { name: 'tiktok_profile_url', type: 'TEXT', default: 'NULL' },
      { name: 'tiktok_verified', type: 'BOOLEAN', default: 'false' },
      { name: 'google_id', type: 'TEXT', default: 'NULL' },
      { name: 'google_profile_url', type: 'TEXT', default: 'NULL' },
      { name: 'memos', type: 'TEXT', default: 'NULL' },
      { name: 'theme_id', type: 'INTEGER', default: 'NULL' },
      { name: 'exclude_from_leaderboard', type: 'BOOLEAN', default: 'false' },
    ];
    
    // Get existing columns in the users table
    const existingColumnsResult = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users'
    `);
    
    const existingColumns = existingColumnsResult.rows.map(row => row.column_name);
    log(`Existing columns in users table: ${existingColumns.join(', ')}`);
    
    // Add missing columns
    for (const column of requiredColumns) {
      if (!existingColumns.includes(column.name)) {
        log(`Missing column '${column.name}' detected. Adding it now...`);
        
        try {
          await client.query(`
            ALTER TABLE users 
            ADD COLUMN ${column.name} ${column.type} DEFAULT ${column.default}
          `);
          log(`Successfully added ${column.name} column to users table`);
        } catch (alterError) {
          log(`Error adding ${column.name} column: ${alterError.message}`);
          log('Continuing with fix process anyway...');
        }
      } else {
        log(`Column '${column.name}' already exists in users table`);
      }
    }
    
    // 2. Create helper function for safe user updates
    log('Creating helper function for safe Google user updates...');
    await client.query(`
      CREATE OR REPLACE FUNCTION update_google_user_safely(
        user_id INTEGER,
        google_id TEXT,
        google_profile_url TEXT,
        email_verified BOOLEAN
      ) RETURNS TABLE (
        id INTEGER,
        username TEXT,
        email TEXT,
        is_admin BOOLEAN
      ) AS $$
      BEGIN
        -- First ensure role is set if it exists as a column
        IF EXISTS (
          SELECT 1 
          FROM information_schema.columns 
          WHERE table_name = 'users' AND column_name = 'role'
        ) THEN
          UPDATE users
          SET role = COALESCE(role, 'user')
          WHERE id = update_google_user_safely.user_id AND role IS NULL;
        END IF;
        
        -- Then do the main update with or without updated_at
        IF EXISTS (
          SELECT 1 
          FROM information_schema.columns 
          WHERE table_name = 'users' AND column_name = 'updated_at'
        ) THEN
          -- Use updated_at in the update
          RETURN QUERY
          UPDATE users 
          SET 
            google_id = update_google_user_safely.google_id,
            google_profile_url = update_google_user_safely.google_profile_url,
            email_verified = update_google_user_safely.email_verified,
            updated_at = NOW()
          WHERE id = update_google_user_safely.user_id
          RETURNING id, username, email, is_admin;
        ELSE
          -- Skip updated_at in the update
          RETURN QUERY
          UPDATE users 
          SET 
            google_id = update_google_user_safely.google_id,
            google_profile_url = update_google_user_safely.google_profile_url,
            email_verified = update_google_user_safely.email_verified
          WHERE id = update_google_user_safely.user_id
          RETURNING id, username, email, is_admin;
        END IF;
      END;
      $$ LANGUAGE plpgsql;
    `);
    log('Successfully created helper function for user updates');
    
    // 3. Check if there are any Google-authenticated users that need fixing
    log('Checking for Google-authenticated users...');
    const googleUsers = await client.query(`
      SELECT id, username, email, google_id, google_profile_url
      FROM users
      WHERE google_id IS NOT NULL
    `);
    
    log(`Found ${googleUsers.rows.length} users with Google authentication`);
    
    // 4. Fix any potential issues with existing users
    log('Ensuring all user records have required fields set...');
    
    // First fix all Google users
    if (googleUsers.rows.length > 0) {
      log('Fixing Google-authenticated users...');
      
      for (const user of googleUsers.rows) {
        try {
          // Make sure email_verified is set for Google users
          await client.query(`
            UPDATE users
            SET 
              email_verified = true,
              role = COALESCE(role, 'user')
            WHERE id = $1 AND (email_verified IS NULL OR email_verified = false OR role IS NULL)
          `, [user.id]);
          
          log(`Updated Google user ${user.id} (${user.username})`);
        } catch (userError) {
          log(`Error updating Google user ${user.id}: ${userError.message}`);
        }
      }
    }
    
    // Now fix all users that might be missing the role
    log('Fixing users with missing role field...');
    try {
      const result = await client.query(`
        UPDATE users
        SET role = 'user'
        WHERE role IS NULL
        RETURNING id, username
      `);
      
      const updatedCount = result.rows.length;
      log(`Fixed role for ${updatedCount} users`);
      
      if (updatedCount > 0) {
        result.rows.forEach(user => {
          log(`  - Set role='user' for user ${user.id} (${user.username})`);
        });
      }
    } catch (roleError) {
      log(`Error fixing user roles: ${roleError.message}`);
    }
    
    // 5. Create a trigger for automatically updating the updated_at column
    log('Creating trigger for automatic updated_at timestamp updates...');
    
    // First create the trigger function
    await client.query(`
      CREATE OR REPLACE FUNCTION trigger_set_timestamp()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);
    
    // Then create the trigger (drop first if exists to avoid errors)
    await client.query(`
      DROP TRIGGER IF EXISTS set_timestamp ON users;
      
      CREATE TRIGGER set_timestamp
      BEFORE UPDATE ON users
      FOR EACH ROW
      EXECUTE FUNCTION trigger_set_timestamp();
    `);
    
    log('Successfully created timestamp update trigger');
    
    log('Google authentication fix completed successfully!');
    return true;
  } catch (error) {
    log(`ERROR during fix process: ${error.message}`);
    log(error.stack);
    return false;
  } finally {
    // Always close the database connection
    await client.end();
    log('Database connection closed');
  }
}

// Run the script
(async () => {
  try {
    const success = await fixGoogleAuth();
    process.exit(success ? 0 : 1);
  } catch (error) {
    console.error('Unhandled error:', error);
    process.exit(1);
  }
})();