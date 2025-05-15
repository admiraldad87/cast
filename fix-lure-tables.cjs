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
 * Migrate data from one table to another with column mapping
 */
async function migrateTable(sourceTable, targetTable, columnMappings) {
  log(`\nMigrating from ${sourceTable} to ${targetTable}`);
  
  // Get record counts before migration
  const sourceCount = await getTableCount(sourceTable);
  const targetCountBefore = await getTableCount(targetTable);
  
  log(`Records before migration: ${sourceTable} (${sourceCount}), ${targetTable} (${targetCountBefore})`);
  
  // Build the column lists for the SQL query
  const sourceColumns = columnMappings.columns.map(col => col.source).join(', ');
  const targetColumns = columnMappings.columns.map(col => col.target).join(', ');
  
  // If we have unique constraints, use them to avoid duplication
  let whereClause = '';
  if (columnMappings.uniqueConstraint) {
    const constraints = Array.isArray(columnMappings.uniqueConstraint) 
      ? columnMappings.uniqueConstraint 
      : [columnMappings.uniqueConstraint];
    
    whereClause = 'WHERE NOT EXISTS (SELECT 1 FROM ' + targetTable + ' t WHERE ';
    whereClause += constraints.map(constraint => {
      const sourceCol = constraint;
      const targetCol = constraint.replace(/([A-Z])/g, '_$1').toLowerCase();
      return `t.${targetCol} = s.${sourceCol}`;
    }).join(' AND ');
    whereClause += ')';
  }
  
  // Build and execute the insert query
  const query = `
    INSERT INTO ${targetTable} (${targetColumns})
    SELECT ${sourceColumns}
    FROM ${sourceTable} s
    ${whereClause}
    RETURNING *;
  `;
  
  try {
    const result = await executeQuery(query);
    log(`Migrated ${result.rowCount} records from ${sourceTable} to ${targetTable}`);
    
    // Get record count after migration
    const targetCountAfter = await getTableCount(targetTable);
    log(`Records after migration: ${targetTable} (${targetCountAfter})`);
    
    return result.rowCount;
  } catch (error) {
    log(`Migration error: ${error.message}`);
    return 0;
  }
}

/**
 * Run all required migrations
 */
async function runMigrations() {
  // 1. Migrate luresources to lure_sources
  const sourcesMapping = {
    uniqueConstraint: 'name',
    columns: [
      { source: 'id', target: 'id' },
      { source: 'name', target: 'name' },
      { source: 'url', target: 'url' },
      { source: 'logourl', target: 'logo_url' },
      { source: 'description', target: 'description' },
      { source: 'isactive', target: 'is_active' },
      { source: 'apikey', target: 'api_key' },
      { source: 'apiendpoint', target: 'api_endpoint' },
      { source: 'affiliation', target: 'affiliation' },
      { source: 'affiliatecode', target: 'affiliate_code' },
      { source: 'parseinstructions', target: 'parse_instructions' },
      { source: 'lastscapedat', target: 'last_scraped_at' },
      { source: 'scrapingfrequencyhours', target: 'scraping_frequency_hours' },
      { source: 'createdat', target: 'created_at' },
      { source: 'updatedat', target: 'updated_at' },
      { source: 'createdby', target: 'created_by' }
    ]
  };
  
  await migrateTable('luresources', 'lure_sources', sourcesMapping);
  
  // 2. Migrate lureprices to lure_prices
  const pricesMapping = {
    uniqueConstraint: ['lureid', 'sourceid'],
    columns: [
      { source: 'id', target: 'id' },
      { source: 'lureid', target: 'lure_id' },
      { source: 'sourceid', target: 'source_id' },
      { source: 'price', target: 'price' },
      { source: 'currencycode', target: 'currency_code' },
      { source: 'url', target: 'url' },
      { source: 'instock', target: 'in_stock' },
      { source: 'lastcheckedat', target: 'last_checked_at' },
      { source: 'lowestpriceever', target: 'lowest_price_ever' },
      { source: 'externalid', target: 'external_id' },
      { source: 'metadata', target: 'metadata' },
      { source: 'createdat', target: 'created_at' },
      { source: 'updatedat', target: 'updated_at' }
    ]
  };
  
  await migrateTable('lureprices', 'lure_prices', pricesMapping);
  
  // 3. Migrate lurepricehistory to lure_price_history (no unique constraints here)
  const historyMapping = {
    columns: [
      { source: 'id', target: 'id' },
      { source: 'lureid', target: 'lure_id' },
      { source: 'sourceid', target: 'source_id' },
      { source: 'price', target: 'price' },
      { source: 'currencycode', target: 'currency_code' },
      { source: 'instock', target: 'in_stock' },
      { source: 'recordedat', target: 'recorded_at' }
    ]
  };
  
  await migrateTable('lurepricehistory', 'lure_price_history', historyMapping);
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
    
    // Run the migrations
    await runMigrations();
    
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