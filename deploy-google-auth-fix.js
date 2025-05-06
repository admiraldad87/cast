/**
 * PRODUCTION DEPLOYMENT SCRIPT
 * 
 * This script fixes Google authentication issues in the live environment by:
 * 1. Adding the missing updated_at column to the users table
 * 2. Creating helper functions for safer user updates
 * 3. Modifying any Google-authenticated user records to ensure compatibility
 * 
 * This script is designed to be run directly on the production server.
 * No arguments needed - just run with Node.js.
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
    
    // 1. Check if updated_at column exists in users table
    log('Checking for updated_at column in users table...');
    const columnCheck = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'updated_at'
    `);
    
    if (columnCheck.rows.length === 0) {
      log('updated_at column does not exist in users table, adding it now...');
      
      try {
        await client.query(`
          ALTER TABLE users 
          ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        `);
        log('Successfully added updated_at column to users table');
      } catch (alterError) {
        log(`Error adding updated_at column: ${alterError.message}`);
        log('Continuing with fix process anyway...');
      }
    } else {
      log('updated_at column already exists in users table');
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
    
    // 4. Fix any potential issues with existing Google user records
    if (googleUsers.rows.length > 0) {
      log('Ensuring Google user records are properly set up...');
      
      for (const user of googleUsers.rows) {
        try {
          // Make sure email_verified is set for Google users
          await client.query(`
            UPDATE users
            SET email_verified = true
            WHERE id = $1 AND (email_verified IS NULL OR email_verified = false)
          `, [user.id]);
          
          log(`Updated user ${user.id} (${user.username}) Google authentication record`);
        } catch (userError) {
          log(`Error updating user ${user.id}: ${userError.message}`);
        }
      }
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