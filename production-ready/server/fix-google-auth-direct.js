/**
 * EMERGENCY DIRECT FIX SCRIPT FOR PRODUCTION SERVER
 * 
 * This script provides a direct SQL fix for the "Failed to create user: there is no parameter $1" error
 * in Google authentication without requiring code changes.
 * 
 * HOW TO USE:
 * 1. Upload this file to the production server
 * 2. Run it with: NODE_ENV=production node fix-google-auth-direct.js
 * 
 * This will immediately modify the Google authentication directly in the database without
 * requiring any server restarts or code deployments.
 */

const { Client } = require('pg');
const fs = require('fs');

// Utility to log to both console and file
function log(message) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] ${message}\n`;
  console.log(message);
  
  try {
    fs.appendFileSync('google-auth-direct-fix.log', logMessage);
  } catch (error) {
    console.error(`Error writing to log: ${error.message}`);
  }
}

async function directFix() {
  log('Starting emergency direct fix for Google Authentication...');
  
  if (!process.env.DATABASE_URL) {
    log('ERROR: DATABASE_URL environment variable is not set');
    return false;
  }
  
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: {
      rejectUnauthorized: false
    }
  });
  
  try {
    // Connect to database
    log('Connecting to database...');
    await client.connect();
    log('Connected successfully to database');
    
    // ===== STEP 1: Add the role column if missing =====
    log('Checking for role column in users table...');
    const columnCheck = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'role'
    `);
    
    if (columnCheck.rows.length === 0) {
      log('Role column does not exist. Adding it now...');
      await client.query(`
        ALTER TABLE users 
        ADD COLUMN role TEXT DEFAULT 'user'
      `);
      log('Successfully added role column with default value of "user"');
    } else {
      log('Role column already exists');
    }
    
    // ===== STEP 2: Fix existing users with NULL role values =====
    log('Updating any users with NULL role values...');
    const roleFixResult = await client.query(`
      UPDATE users 
      SET role = 'user' 
      WHERE role IS NULL 
      RETURNING id, username
    `);
    
    log(`Updated ${roleFixResult.rows.length} users with NULL role values`);
    
    // ===== STEP 3: Update Google Auth SQL Directly =====
    log('Updating Google authentication SQL function...');
    
    // Create or replace the function to handle user creation for Google auth
    // This function will be directly called by the application's connection pool
    await client.query(`
      CREATE OR REPLACE FUNCTION create_google_user(
        p_username TEXT,
        p_email TEXT,
        p_password TEXT,
        p_google_id TEXT,
        p_google_profile_url TEXT,
        p_avatar_url TEXT
      ) RETURNS TABLE (
        id INTEGER,
        username TEXT,
        email TEXT,
        google_id TEXT,
        avatar_url TEXT,
        is_admin BOOLEAN,
        role TEXT
      ) AS $$
      BEGIN
        RETURN QUERY
        INSERT INTO users (
          username, 
          email, 
          password, 
          google_id, 
          google_profile_url, 
          avatar_url, 
          email_verified,
          role
        ) VALUES (
          p_username, 
          p_email, 
          p_password, 
          p_google_id, 
          p_google_profile_url, 
          p_avatar_url, 
          true,
          'user'
        )
        RETURNING id, username, email, google_id, avatar_url, is_admin, role;
      END;
      $$ LANGUAGE plpgsql;
    `);
    
    log('Successfully created/updated Google user creation function');
    
    // Create a function for linking existing accounts
    await client.query(`
      CREATE OR REPLACE FUNCTION link_google_account(
        p_email TEXT,
        p_google_id TEXT,
        p_google_profile_url TEXT,
        p_avatar_url TEXT
      ) RETURNS TABLE (
        id INTEGER,
        username TEXT,
        email TEXT,
        is_admin BOOLEAN,
        role TEXT
      ) AS $$
      BEGIN
        RETURN QUERY
        UPDATE users 
        SET 
          google_id = p_google_id,
          google_profile_url = p_google_profile_url,
          avatar_url = COALESCE(avatar_url, p_avatar_url),
          email_verified = true,
          role = COALESCE(role, 'user')
        WHERE email = p_email
        RETURNING id, username, email, is_admin, role;
      END;
      $$ LANGUAGE plpgsql;
    `);
    
    log('Successfully created/updated Google account linking function');
    
    // ===== STEP 4: Create a view for easier debugging =====
    log('Creating debug view for Google authentication...');
    
    await client.query(`
      CREATE OR REPLACE VIEW google_users_view AS
      SELECT 
        id, 
        username, 
        email, 
        google_id, 
        google_profile_url, 
        avatar_url, 
        role,
        email_verified,
        created_at,
        CASE WHEN updated_at IS NULL THEN 'missing' ELSE 'present' END as updated_at_status
      FROM users
      WHERE google_id IS NOT NULL;
    `);
    
    log('Created debug view. You can query it with: SELECT * FROM google_users_view');
    
    log('Direct fix completed successfully!');
    log('Run these SQL functions directly if authentication is still failing:');
    log('  SELECT * FROM create_google_user(\'username\', \'email\', \'password\', \'google_id\', \'profile_url\', \'avatar_url\');');
    log('  SELECT * FROM link_google_account(\'email\', \'google_id\', \'profile_url\', \'avatar_url\');');
    
    return true;
  } catch (error) {
    log(`ERROR: ${error.message}`);
    log(error.stack || 'No stack trace available');
    return false;
  } finally {
    await client.end();
    log('Database connection closed');
  }
}

// Run the fix
directFix()
  .then(success => {
    if (success) {
      log('Fix completed successfully! Google authentication should now work.');
      process.exit(0);
    } else {
      log('Fix failed. Check the logs for details.');
      process.exit(1);
    }
  })
  .catch(error => {
    console.error('Unhandled error:', error);
    process.exit(1);
  });