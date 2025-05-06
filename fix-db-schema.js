/**
 * Database Schema Fix Script
 * 
 * This script fixes database schema differences between development and production,
 * specifically handling the missing updated_at column in the users table.
 * 
 * Usage:
 * 1. Upload this script to the production server
 * 2. Run with NODE_ENV=production node fix-db-schema.js
 */

const { Client } = require('pg');
const fs = require('fs').promises;
const path = require('path');

// Create PostgreSQL client for direct database access
const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// List of tables that should have updated_at column with default NOW()
const TABLES_WITH_TIMESTAMPS = [
  'users',
  'creators',
  'casts',
  'collections',
  'creek_settings',
  'creek_favorites',
  'user_cast_likes',
  'cast_collections',
  'creek_reports',
  'creek_report_reactions',
  'creek_report_badges',
  'user_creek_report_badges'
];

async function logToFile(message) {
  const timestamp = new Date().toISOString();
  const logMessage = `${timestamp} - ${message}\n`;
  
  try {
    await fs.appendFile('db-schema-fix.log', logMessage);
  } catch (error) {
    console.error('Error writing to log file:', error);
  }
  
  console.log(message);
}

async function ensureColumnsExist() {
  await logToFile('Starting database schema check...');
  
  try {
    await client.connect();
    await logToFile('Connected to database');
    
    // Check and add updated_at column to each table in our list
    for (const table of TABLES_WITH_TIMESTAMPS) {
      // Check if table exists
      const tableExists = await client.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = $1
        );
      `, [table]);
      
      if (!tableExists.rows[0].exists) {
        await logToFile(`Table ${table} does not exist, skipping`);
        continue;
      }
      
      // Check if updated_at column exists
      const columnCheck = await client.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = $1 AND column_name = 'updated_at'
      `, [table]);
      
      if (columnCheck.rows.length === 0) {
        await logToFile(`Adding updated_at column to ${table}`);
        
        try {
          await client.query(`
            ALTER TABLE ${table} 
            ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
          `);
          await logToFile(`Successfully added updated_at column to ${table}`);
        } catch (error) {
          await logToFile(`Error adding updated_at column to ${table}: ${error.message}`);
        }
      } else {
        await logToFile(`updated_at column already exists in ${table}`);
      }
      
      // Check if created_at column exists
      const createdAtCheck = await client.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = $1 AND column_name = 'created_at'
      `, [table]);
      
      if (createdAtCheck.rows.length === 0) {
        await logToFile(`Adding created_at column to ${table}`);
        
        try {
          await client.query(`
            ALTER TABLE ${table} 
            ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
          `);
          await logToFile(`Successfully added created_at column to ${table}`);
        } catch (error) {
          await logToFile(`Error adding created_at column to ${table}: ${error.message}`);
        }
      } else {
        await logToFile(`created_at column already exists in ${table}`);
      }
    }
    
    await logToFile('Schema check completed');
    await logToFile('Creating database helper functions...');
    
    // Create helper function to safely update users with Google data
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
    
    await logToFile('Created update_google_user_safely function');
    
    // Create function to automatically set updated_at on updates
    await client.query(`
      CREATE OR REPLACE FUNCTION trigger_set_timestamp()
      RETURNS TRIGGER AS $$
      BEGIN
        -- Check if updated_at column exists
        IF EXISTS (
          SELECT 1 
          FROM information_schema.columns 
          WHERE table_name = TG_TABLE_NAME AND column_name = 'updated_at'
        ) THEN
          -- Set updated_at to NOW()
          NEW.updated_at = NOW();
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);
    
    await logToFile('Created trigger_set_timestamp function');
    
    // Add triggers to tables
    for (const table of TABLES_WITH_TIMESTAMPS) {
      // Check if table exists
      const tableExists = await client.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = $1
        );
      `, [table]);
      
      if (!tableExists.rows[0].exists) {
        continue;
      }
      
      // Check if updated_at column exists
      const columnCheck = await client.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = $1 AND column_name = 'updated_at'
      `, [table]);
      
      if (columnCheck.rows.length > 0) {
        // Check if trigger already exists
        const triggerCheck = await client.query(`
          SELECT tgname
          FROM pg_trigger
          WHERE tgrelid = $1::regclass
          AND tgname = 'set_timestamp'
        `, [`${table}`]);
        
        if (triggerCheck.rows.length === 0) {
          await logToFile(`Adding update timestamp trigger to ${table}`);
          
          try {
            // Drop existing trigger if it exists
            await client.query(`
              DROP TRIGGER IF EXISTS set_timestamp ON ${table};
            `);
            
            // Create new trigger
            await client.query(`
              CREATE TRIGGER set_timestamp
              BEFORE UPDATE ON ${table}
              FOR EACH ROW
              EXECUTE FUNCTION trigger_set_timestamp();
            `);
            
            await logToFile(`Successfully added update timestamp trigger to ${table}`);
          } catch (error) {
            await logToFile(`Error adding update timestamp trigger to ${table}: ${error.message}`);
          }
        } else {
          await logToFile(`Update timestamp trigger already exists for ${table}`);
        }
      }
    }
    
    await logToFile('Database schema update process completed');
  } catch (error) {
    await logToFile(`Error during schema update: ${error.message}`);
    console.error('Stack trace:', error.stack);
  } finally {
    await client.end();
    await logToFile('Database connection closed');
  }
}

async function run() {
  try {
    await ensureColumnsExist();
    console.log('Database schema fix completed successfully');
  } catch (error) {
    console.error('Error during database schema fix:', error);
  }
}

// Run the script
run().catch(console.error);