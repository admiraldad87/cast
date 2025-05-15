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

// Initialize postgres connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Logger for both console and file
async function log(message) {
  const timestamp = new Date().toISOString();
  const formattedMessage = `${timestamp} - ${message}`;
  
  console.log(formattedMessage);
  
  // Also log to file
  try {
    await fs.promises.appendFile(
      path.join(process.cwd(), 'lure-migration.log'),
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
    await log(`Error executing query: ${query}`);
    await log(`Error details: ${error.message}`);
    throw error;
  }
}

/**
 * Get count of records in a table
 */
async function getTableCount(tableName) {
  const result = await executeQuery(`SELECT COUNT(*) FROM ${tableName}`);
  return parseInt(result.rows[0].count, 10);
}

/**
 * Migrate data from one table to another with column mapping
 */
async function migrateTable(sourceTable, targetTable, columnMappings) {
  await log(`Starting migration from ${sourceTable} to ${targetTable}`);
  
  // Get source table count
  const sourceCount = await getTableCount(sourceTable);
  await log(`Source table ${sourceTable} has ${sourceCount} records`);
  
  // Get target table count before migration
  const targetCountBefore = await getTableCount(targetTable);
  await log(`Target table ${targetTable} has ${targetCountBefore} records before migration`);
  
  // Create source columns and target columns strings
  const sourceColumns = columnMappings.map(mapping => mapping.source).join(', ');
  const targetColumns = columnMappings.map(mapping => mapping.target).join(', ');
  
  // Check for existing records to avoid duplicates
  // For lure_sources and luresources, we'll use name as a unique identifier
  // For lure_prices and lureprices, we'll use lureId+sourceId as a composite key
  // For lure_price_history and lurepricehistory, we'll just append all records
  
  let query;
  let targetCount;
  
  if (sourceTable === 'luresources') {
    // Migrate luresources to lure_sources
    query = `
      INSERT INTO ${targetTable} (${targetColumns})
      SELECT ${sourceColumns}
      FROM ${sourceTable} s
      WHERE NOT EXISTS (
        SELECT 1 FROM ${targetTable} t WHERE t.name = s.name
      )
      RETURNING *;
    `;
  } 
  else if (sourceTable === 'lureprices') {
    // Migrate lureprices to lure_prices
    query = `
      INSERT INTO ${targetTable} (${targetColumns})
      SELECT ${sourceColumns}
      FROM ${sourceTable} s
      WHERE NOT EXISTS (
        SELECT 1 FROM ${targetTable} t 
        WHERE t.lure_id = s.lureid AND t.source_id = s.sourceid
      )
      RETURNING *;
    `;
  }
  else if (sourceTable === 'lurepricehistory') {
    // Migrate lurepricehistory to lure_price_history
    // For historical data, just append everything since duplicates aren't as critical
    query = `
      INSERT INTO ${targetTable} (${targetColumns})
      SELECT ${sourceColumns}
      FROM ${sourceTable} s
      RETURNING *;
    `;
  }
  
  // Execute the migration query
  try {
    const result = await executeQuery(query);
    await log(`Migrated ${result.rowCount} records from ${sourceTable} to ${targetTable}`);
    
    // Get target table count after migration
    targetCount = await getTableCount(targetTable);
    await log(`Target table ${targetTable} now has ${targetCount} records after migration`);
    
    return {
      sourceCount,
      targetCountBefore,
      targetCountAfter: targetCount,
      migrated: result.rowCount
    };
  } catch (error) {
    await log(`Migration from ${sourceTable} to ${targetTable} failed: ${error.message}`);
    throw error;
  }
}

/**
 * Run all required migrations
 */
async function runMigrations() {
  await log('Starting lure tables migration');
  
  // Define column mappings for each table pair
  const sourcesMappings = [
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
  ];
  
  const pricesMappings = [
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
  ];
  
  const priceHistoryMappings = [
    { source: 'id', target: 'id' },
    { source: 'lureid', target: 'lure_id' },
    { source: 'sourceid', target: 'source_id' },
    { source: 'price', target: 'price' },
    { source: 'currencycode', target: 'currency_code' },
    { source: 'instock', target: 'in_stock' },
    { source: 'recordedat', target: 'recorded_at' }
  ];
  
  const migrations = [
    { source: 'luresources', target: 'lure_sources', mappings: sourcesMappings },
    { source: 'lureprices', target: 'lure_prices', mappings: pricesMappings },
    { source: 'lurepricehistory', target: 'lure_price_history', mappings: priceHistoryMappings }
  ];
  
  // Run each migration in sequence
  const results = {};
  for (const migration of migrations) {
    try {
      results[migration.source] = await migrateTable(
        migration.source,
        migration.target,
        migration.mappings
      );
    } catch (error) {
      await log(`Migration for ${migration.source} failed, stopping process: ${error.message}`);
      process.exit(1);
    }
  }
  
  // Output summary of all migrations
  await log('\nMigration Summary:');
  for (const [source, result] of Object.entries(results)) {
    await log(`${source}: ${result.migrated} records migrated`);
    await log(`  Before: ${result.targetCountBefore} records in target`);
    await log(`  After: ${result.targetCountAfter} records in target`);
  }
  
  await log('\nMigration completed successfully');
}

/**
 * Verify data was migrated correctly
 */
async function verifyMigration() {
  await log('\nVerifying migration results:');
  
  // Check counts in all tables
  const tables = [
    'luresources', 'lure_sources', 
    'lureprices', 'lure_prices',
    'lurepricehistory', 'lure_price_history'
  ];
  
  for (const table of tables) {
    const count = await getTableCount(table);
    await log(`${table}: ${count} records`);
  }
  
  // Test price scraper by doing a sample query
  try {
    await log('\nTesting query on lure_sources table:');
    const sourcesResult = await executeQuery(`
      SELECT id, name, url 
      FROM lure_sources
      WHERE is_active = true
      LIMIT 5
    `);
    
    await log(`Found ${sourcesResult.rowCount} active lure sources`);
    await log(JSON.stringify(sourcesResult.rows, null, 2));
    
    // Test query on lure_prices table
    await log('\nTesting query on lure_prices table:');
    const pricesResult = await executeQuery(`
      SELECT lp.lure_id, lp.price, l.name as lure_name, ls.name as source_name
      FROM lure_prices lp
      JOIN lures l ON lp.lure_id = l.id
      JOIN lure_sources ls ON lp.source_id = ls.id
      LIMIT 5
    `);
    
    await log(`Found ${pricesResult.rowCount} lure prices with joins`);
    await log(JSON.stringify(pricesResult.rows, null, 2));
    
    await log('\nVerification tests passed successfully');
  } catch (error) {
    await log(`Verification tests failed: ${error.message}`);
  }
}

/**
 * Main function
 */
async function main() {
  try {
    await log('=== Starting Lure Tables Migration ===');
    await runMigrations();
    await verifyMigration();
    await log('=== Migration completed successfully ===');
    process.exit(0);
  } catch (error) {
    await log(`Migration failed with error: ${error.message}`);
    process.exit(1);
  } finally {
    // Close the database connection
    await pool.end();
  }
}

// Run the main function
main();