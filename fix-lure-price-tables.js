import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set. Did you forget to provision a database?");
}

// Create pool with proper SSL configuration
const sslOptions = process.env.NODE_ENV === 'production' 
  ? { rejectUnauthorized: false } 
  : false;

const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL,
  ssl: sslOptions
});

async function logToFile(message) {
  const logMessage = `[${new Date().toISOString()}] ${message}\n`;
  fs.appendFileSync(path.join(process.cwd(), 'schema-fixes.log'), logMessage);
  console.log(message);
}

async function createLurePriceTables() {
  const client = await pool.connect();
  try {
    await logToFile('Creating lure price tables if they don\'t exist...');

    // Lure Sources table
    await client.query(`
      CREATE TABLE IF NOT EXISTS lure_sources (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        url TEXT NOT NULL,
        logo_url TEXT,
        description TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        api_key TEXT,
        api_endpoint TEXT,
        affiliation BOOLEAN DEFAULT FALSE,
        affiliate_code TEXT,
        parse_instructions JSONB,
        last_scraped_at TIMESTAMP WITH TIME ZONE,
        scraping_frequency_hours INTEGER DEFAULT 12,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        created_by INTEGER REFERENCES users(id)
      );
    `);
    await logToFile('Created lure_sources table');

    // Lure Prices table
    await client.query(`
      CREATE TABLE IF NOT EXISTS lure_prices (
        id SERIAL PRIMARY KEY,
        lure_id INTEGER NOT NULL REFERENCES lures(id) ON DELETE CASCADE,
        source_id INTEGER NOT NULL REFERENCES lure_sources(id) ON DELETE CASCADE,
        price NUMERIC(10, 2) NOT NULL,
        currency_code TEXT NOT NULL DEFAULT 'USD',
        url TEXT NOT NULL,
        in_stock BOOLEAN DEFAULT TRUE,
        last_checked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
        lowest_price_ever BOOLEAN DEFAULT FALSE,
        external_id TEXT,
        metadata JSONB,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE(lure_id, source_id)
      );
    `);
    await logToFile('Created lure_prices table');

    // Lure Price History table
    await client.query(`
      CREATE TABLE IF NOT EXISTS lure_price_history (
        id SERIAL PRIMARY KEY,
        lure_id INTEGER NOT NULL REFERENCES lures(id) ON DELETE CASCADE,
        source_id INTEGER NOT NULL REFERENCES lure_sources(id) ON DELETE CASCADE,
        price NUMERIC(10, 2) NOT NULL,
        currency_code TEXT NOT NULL DEFAULT 'USD',
        in_stock BOOLEAN DEFAULT TRUE,
        recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
      );
    `);
    await logToFile('Created lure_price_history table');

    // User Price Alerts table
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_price_alerts (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        lure_id INTEGER NOT NULL REFERENCES lures(id) ON DELETE CASCADE,
        target_price NUMERIC(10, 2) NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        email_alert BOOLEAN DEFAULT TRUE,
        sms_alert BOOLEAN DEFAULT FALSE,
        push_alert BOOLEAN DEFAULT TRUE,
        any_source BOOLEAN DEFAULT TRUE,
        specific_source_id INTEGER REFERENCES lure_sources(id),
        last_triggered_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE(user_id, lure_id)
      );
    `);
    await logToFile('Created user_price_alerts table');

    // Lure Scraping Logs table
    await client.query(`
      CREATE TABLE IF NOT EXISTS lure_scraping_logs (
        id SERIAL PRIMARY KEY,
        source_id INTEGER NOT NULL REFERENCES lure_sources(id) ON DELETE CASCADE,
        start_time TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
        end_time TIMESTAMP WITH TIME ZONE,
        status TEXT NOT NULL DEFAULT 'started',
        lures_scraped INTEGER DEFAULT 0,
        prices_updated INTEGER DEFAULT 0,
        error_message TEXT,
        log_details JSONB
      );
    `);
    await logToFile('Created lure_scraping_logs table');

    // Check if all tables were created
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('lure_sources', 'lure_prices', 'lure_price_history', 'user_price_alerts', 'lure_scraping_logs');
    `);

    await logToFile(`Successfully verified ${result.rows.length} lure price tables`);
    await logToFile('Tables created are: ' + result.rows.map(r => r.table_name).join(', '));

    return true;
  } catch (error) {
    await logToFile(`Error creating lure price tables: ${error.message}`);
    console.error('Error details:', error);
    return false;
  } finally {
    client.release();
  }
}

async function checkLuresTables() {
  const client = await pool.connect();
  try {
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'lures';
    `);
    
    if (result.rows.length === 0) {
      await logToFile('ERROR: lures table does not exist - cannot create dependent tables');
      return false;
    }
    
    await logToFile('Lures table exists, can proceed with creating price tables');
    return true;
  } catch (error) {
    await logToFile(`Error checking lures table: ${error.message}`);
    return false;
  } finally {
    client.release();
  }
}

async function run() {
  try {
    console.log("Starting fix-lure-price-tables.js script...");
    
    const luresExist = await checkLuresTables();
    if (!luresExist) {
      console.log("Cannot proceed - lures table doesn't exist");
      return;
    }
    
    const success = await createLurePriceTables();
    
    if (success) {
      console.log("Successfully created lure price tables!");
    } else {
      console.log("Failed to create some tables. Check schema-fixes.log for details.");
    }
  } catch (error) {
    console.error("Script error:", error);
  } finally {
    await pool.end();
  }
}

run();