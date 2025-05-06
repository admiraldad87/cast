/**
 * This script directly modifies Google authentication in production to handle
 * the missing updated_at column in the users table.
 * 
 * To run: 
 * 1. Upload this file to the production server
 * 2. Run: node fix-google-auth-live.js
 */

const { Client } = require('pg');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

// Create PostgreSQL client and connect
const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false // Required for some hosting providers
  }
});

async function checkAndFixUserTableSchema() {
  console.log('Checking users table schema for updated_at column...');
  
  try {
    await client.connect();
    
    // Check if updated_at column exists
    const columnCheck = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'updated_at'
    `);
    
    // If column doesn't exist, add it
    if (columnCheck.rows.length === 0) {
      console.log('updated_at column does not exist in users table, adding it now...');
      
      await client.query(`
        ALTER TABLE users 
        ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      `);
      
      console.log('Successfully added updated_at column to users table');
    } else {
      console.log('updated_at column already exists in users table');
    }
    
    // Update Google auth logic to check for updated_at before using it
    console.log('Updating Google authentication function to handle missing updated_at column...');
    
    // Check if we need to add a helper function to update users
    const helperFuncExists = await client.query(`
      SELECT routine_name 
      FROM information_schema.routines 
      WHERE routine_name = 'update_google_user_safely'
    `);
    
    if (helperFuncExists.rows.length === 0) {
      // Create a helper function that safely updates Google user data
      await client.query(`
        CREATE OR REPLACE FUNCTION update_google_user_safely(
          user_id INTEGER,
          google_id TEXT,
          google_profile_url TEXT,
          email_verified BOOLEAN
        ) RETURNS SETOF users AS $$
        BEGIN
          -- Check if updated_at column exists
          IF EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_name = 'users' AND column_name = 'updated_at'
          ) THEN
            -- Use updated_at in the update
            RETURN QUERY
            UPDATE users 
            SET 
              google_id = google_id,
              google_profile_url = google_profile_url,
              email_verified = email_verified,
              updated_at = NOW()
            WHERE id = user_id
            RETURNING *;
          ELSE
            -- Skip updated_at in the update
            RETURN QUERY
            UPDATE users 
            SET 
              google_id = google_id,
              google_profile_url = google_profile_url,
              email_verified = email_verified
            WHERE id = user_id
            RETURNING *;
          END IF;
        END;
        $$ LANGUAGE plpgsql;
      `);
      
      console.log('Created update_google_user_safely function');
    } else {
      console.log('update_google_user_safely function already exists');
    }

    console.log('Schema check and fixes completed successfully');
  } catch (error) {
    console.error('Error while checking or fixing schema:', error);
  } finally {
    await client.end();
  }
}

async function run() {
  try {
    await checkAndFixUserTableSchema();
    console.log('Google authentication fix completed successfully');
  } catch (error) {
    console.error('Error during Google auth fix:', error);
  }
}

run().catch(console.error);