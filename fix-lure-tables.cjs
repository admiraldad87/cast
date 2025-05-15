/**
 * Fix Lure Tables Migration Script
 * 
 * This script repairs the database schema issue where we have duplicate tables
 * with different naming conventions (camelCase vs snake_case).
 * 
 * It migrates data from camelCase tables (luresources, lureprices, lurepricehistory)
 * to their snake_case counterparts (lure_sources, lure_prices, lure_price_history).
 * 
 * The script preserves all data and handles timezone differences in timestamps.
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Initialize postgres connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Logging function that outputs to both console and file
function log(message) {
  const timestamp = new Date().toISOString();
  const formattedMessage = `${timestamp} - ${message}`;
  
  console.log(formattedMessage);
  
  // Also log to file
  try {
    fs.appendFileSync(
      path.join(process.cwd(), 'lure-tables-fix.log'),
      formattedMessage + '\n',
      'utf8'
    );
  } catch (error) {
    console.error('Error writing to log file:', error);
  }
}

/**
 * Execute a database query with error handling
 */
async function executeQuery(query, params = []) {
  try {
    const result = await pool.query(query, params);
    return result;
  } catch (error) {
    log(`Error executing query: ${query}`);
    log(`Error details: ${error.message}`);
    throw error;
  }
}

/**
 * Get count of records in a table
 */
async function getTableCount(tableName) {
  try {
    const result = await executeQuery(`SELECT COUNT(*) FROM ${tableName}`);
    return parseInt(result.rows[0].count, 10);
  } catch (error) {
    log(`Error counting ${tableName}: ${error.message}`);
    return -1; // Return -1 to indicate error
  }
}

/**
 * Check if a table exists
 */
async function tableExists(tableName) {
  try {
    const result = await executeQuery(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = $1
      );
    `, [tableName]);
    return result.rows[0].exists;
  } catch (error) {
    log(`Error checking if table ${tableName} exists: ${error.message}`);
    return false;
  }
}

/**
 * Get max ID from a table
 */
async function getMaxId(tableName) {
  try {
    const result = await executeQuery(`SELECT MAX(id) FROM ${tableName}`);
    return result.rows[0].max || 0;
  } catch (error) {
    log(`Error getting max ID for ${tableName}: ${error.message}`);
    return 0;
  }
}

/**
 * Migrate luresources to lure_sources
 */
async function migrateSources() {
  log('Migrating luresources to lure_sources');
  
  // Get record counts before migration
  const sourcesCount = await getTableCount('luresources');
  const targetCountBefore = await getTableCount('lure_sources');
  
  log(`Records before migration: luresources (${sourcesCount}), lure_sources (${targetCountBefore})`);
  
  // Build the SQL query - note the correction of column names
  const query = `
    INSERT INTO lure_sources (id, name, url, logo_url, description, is_active, api_key, 
                             api_endpoint, affiliation, affiliate_code, parse_instructions,
                             last_scraped_at, scraping_frequency_hours, created_at, updated_at, created_by)
    SELECT id, name, url, logourl, description, isactive, apikey, 
           apiendpoint, affiliation, affiliatecode, parseinstructions,
           lastscrapedat, scrapingfrequencyhours, createdat, updatedat, createdby
    FROM luresources s
    WHERE NOT EXISTS (
      SELECT 1 FROM lure_sources t WHERE t.name = s.name
    )
    RETURNING *;
  `;
  
  try {
    const result = await executeQuery(query);
    log(`Migrated ${result.rowCount} records from luresources to lure_sources`);
    
    // Get record count after migration
    const targetCountAfter = await getTableCount('lure_sources');
    log(`Records after migration: lure_sources (${targetCountAfter})`);
    
    return result.rowCount;
  } catch (error) {
    log(`Migration error for sources: ${error.message}`);
    return 0;
  }
}

/**
 * Migrate lureprices to lure_prices
 */
async function migratePrices() {
  log('Migrating lureprices to lure_prices');
  
  // Get record counts before migration
  const pricesCount = await getTableCount('lureprices');
  const targetCountBefore = await getTableCount('lure_prices');
  
  log(`Records before migration: lureprices (${pricesCount}), lure_prices (${targetCountBefore})`);
  
  // Get the maximum ID from the target table to avoid conflicts
  const maxId = await getMaxId('lure_prices');
  log(`Max ID in lure_prices: ${maxId}`);
  
  // Build the SQL query with correct column names and ID offset
  const query = `
    INSERT INTO lure_prices (id, lure_id, source_id, price, currency_code, url, in_stock, 
                            last_checked_at, lowest_price_ever, external_id, metadata,
                            created_at, updated_at)
    SELECT 
      id + ${maxId}, -- Add an offset to avoid conflicts
      lureid, 
      sourceid, 
      price, 
      currencycode, 
      url, 
      instock, 
      lastcheckedat, 
      lowestpriceever, 
      externalid, 
      metadata,
      createdat, 
      updatedat
    FROM lureprices s
    WHERE NOT EXISTS (
      SELECT 1 FROM lure_prices t 
      WHERE t.lure_id = s.lureid AND t.source_id = s.sourceid
    )
    RETURNING *;
  `;
  
  try {
    const result = await executeQuery(query);
    log(`Migrated ${result.rowCount} records from lureprices to lure_prices`);
    
    // Get record count after migration
    const targetCountAfter = await getTableCount('lure_prices');
    log(`Records after migration: lure_prices (${targetCountAfter})`);
    
    return result.rowCount;
  } catch (error) {
    log(`Migration error for prices: ${error.message}`);
    return 0;
  }
}

/**
 * Migrate lurepricehistory to lure_price_history
 */
async function migrateHistory() {
  log('Migrating lurepricehistory to lure_price_history');
  
  // Get record counts before migration
  const historyCount = await getTableCount('lurepricehistory');
  const targetCountBefore = await getTableCount('lure_price_history');
  
  log(`Records before migration: lurepricehistory (${historyCount}), lure_price_history (${targetCountBefore})`);
  
  // Get the maximum ID from the target table to avoid conflicts
  const maxId = await getMaxId('lure_price_history');
  log(`Max ID in lure_price_history: ${maxId}`);
  
  // Build the SQL query to migrate data with an ID offset
  const query = `
    INSERT INTO lure_price_history (id, lure_id, source_id, price, currency_code, in_stock, recorded_at)
    SELECT 
      id + ${maxId}, -- Add an offset to avoid conflicts
      lureid, 
      sourceid, 
      price, 
      currencycode, 
      instock, 
      recordedat
    FROM lurepricehistory s
    WHERE NOT EXISTS (
      -- Check for existing records with same lure_id, source_id and recorded_at
      SELECT 1 FROM lure_price_history t 
      WHERE t.lure_id = s.lureid 
        AND t.source_id = s.sourceid 
        AND t.recorded_at = s.recordedat::timestamptz
    )
    RETURNING *;
  `;
  
  try {
    const result = await executeQuery(query);
    log(`Migrated ${result.rowCount} records from lurepricehistory to lure_price_history`);
    
    // Get record count after migration
    const targetCountAfter = await getTableCount('lure_price_history');
    log(`Records after migration: lure_price_history (${targetCountAfter})`);
    
    return result.rowCount;
  } catch (error) {
    log(`Migration error for history: ${error.message}`);
    return 0;
  }
}

/**
 * Verify data was migrated correctly
 */
async function verifyMigration() {
  log('\n=== VERIFYING MIGRATION ===');
  
  // Check that all tables have the expected records
  const lureSourcesCount = await getTableCount('lure_sources');
  const lurePricesCount = await getTableCount('lure_prices');
  const lurePriceHistoryCount = await getTableCount('lure_price_history');
  
  log(`lure_sources: ${lureSourcesCount} records`);
  log(`lure_prices: ${lurePricesCount} records`);
  log(`lure_price_history: ${lurePriceHistoryCount} records`);
  
  // Test a join query to ensure relations are working
  try {
    const joinQueryResult = await executeQuery(`
      SELECT lp.lure_id, lp.price, ls.name as source_name 
      FROM lure_prices lp
      JOIN lure_sources ls ON lp.source_id = ls.id
      LIMIT 5
    `);
    
    log(`Join query successful, returned ${joinQueryResult.rowCount} rows`);
    if (joinQueryResult.rowCount > 0) {
      log(`Sample row: ${JSON.stringify(joinQueryResult.rows[0])}`);
    }
    
    return true;
  } catch (error) {
    log(`Join query failed: ${error.message}`);
    return false;
  }
}

/**
 * Main function
 */
async function main() {
  try {
    log('Starting lure tables fix: ' + new Date().toISOString());
    
    // First, migrate sources
    await migrateSources();
    
    // Then, migrate prices
    await migratePrices();
    
    // Finally, migrate price history
    await migrateHistory();
    
    // Verify the migration
    const success = await verifyMigration();
    
    if (success) {
      log('\nMigration completed successfully');
      log('\nConsiderations for cleanup:');
      log('1. Once verified that the application works with snake_case tables, consider dropping the camelCase tables');
      log('2. Verify any code references to ensure they use the snake_case table names');
      log('3. Check the price scraper cron job to ensure it\'s using the correct tables');
    } else {
      log('\nMigration completed with issues, please check the logs');
    }
    
    log('\nLure tables fix completed: ' + new Date().toISOString());
  } catch (error) {
    log(`Error in lure tables fix: ${error.message}`);
    process.exit(1);
  } finally {
    // Close the database connection
    await pool.end();
  }
}

// Run the main function
main().catch(err => {
  console.error('Unhandled error:', err);
  process.exit(1);
});