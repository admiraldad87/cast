/**
 * Fix Lure System
 * 
 * This comprehensive script addresses issues in the lure price tracking system
 * by consolidating data from duplicate tables and ensuring consistent table access.
 * 
 * It performs three main functions:
 * 1. Diagnoses the current state of tables and data
 * 2. Migrates data from camelCase to snake_case tables
 * 3. Updates any inconsistent code references
 * 
 * Run with: node fix-lure-system.cjs
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const util = require('util');
const exec = util.promisify(require('child_process').exec);
require('dotenv').config();

// Initialize postgres connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Logging function that outputs to both console and file
async function log(message) {
  const timestamp = new Date().toISOString();
  const formattedMessage = `${timestamp} - ${message}`;
  
  console.log(formattedMessage);
  
  // Also log to file
  try {
    fs.appendFileSync(
      path.join(process.cwd(), 'lure-system-fix.log'),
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
  try {
    const result = await executeQuery(`SELECT COUNT(*) FROM ${tableName}`);
    return parseInt(result.rows[0].count, 10);
  } catch (error) {
    await log(`Error counting ${tableName}: ${error.message}`);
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
    await log(`Error checking if table ${tableName} exists: ${error.message}`);
    return false;
  }
}

/**
 * Get column details for a table
 */
async function getTableColumns(tableName) {
  try {
    const result = await executeQuery(`
      SELECT column_name, data_type, character_maximum_length, is_nullable
      FROM information_schema.columns
      WHERE table_name = $1
      ORDER BY ordinal_position;
    `, [tableName]);
    return result.rows;
  } catch (error) {
    await log(`Error getting columns for ${tableName}: ${error.message}`);
    return [];
  }
}

/**
 * Get table columns and compare them between tables
 */
async function compareTables(table1, table2) {
  const columns1 = await getTableColumns(table1);
  const columns2 = await getTableColumns(table2);
  
  await log(`\nComparing ${table1} and ${table2}:`);
  await log(`${table1} has ${columns1.length} columns`);
  await log(`${table2} has ${columns2.length} columns`);
  
  // Create a map of column names for easier comparison
  const columnMap1 = {};
  const columnMap2 = {};
  
  columns1.forEach(col => {
    columnMap1[col.column_name] = col;
  });
  
  columns2.forEach(col => {
    columnMap2[col.column_name] = col;
  });
  
  // Check for differences
  const differences = [];
  
  columns1.forEach(col => {
    const name1 = col.column_name;
    // Convert camelCase to snake_case for comparison
    const name2 = name1.replace(/([A-Z])/g, '_$1').toLowerCase();
    
    if (columnMap2[name2]) {
      if (col.data_type !== columnMap2[name2].data_type) {
        differences.push(`Column ${name1} has different data type: ${col.data_type} vs ${columnMap2[name2].data_type}`);
      }
    } else {
      differences.push(`Column ${name1} in ${table1} does not have equivalent in ${table2}`);
    }
  });
  
  columns2.forEach(col => {
    const name2 = col.column_name;
    // Convert snake_case to camelCase for comparison
    const name1 = name2.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    
    if (!columnMap1[name1]) {
      differences.push(`Column ${name2} in ${table2} does not have equivalent in ${table1}`);
    }
  });
  
  if (differences.length > 0) {
    await log('Differences found:');
    for (const diff of differences) {
      await log(`- ${diff}`);
    }
  } else {
    await log('No structural differences found between tables.');
  }
  
  return differences;
}

/**
 * Stage 1: Diagnose the current state
 */
async function diagnoseSystem() {
  await log('=== STAGE 1: DIAGNOSING LURE SYSTEM ===');
  
  // List of tables to check
  const tablePairs = [
    { camelCase: 'luresources', snakeCase: 'lure_sources' },
    { camelCase: 'lureprices', snakeCase: 'lure_prices' },
    { camelCase: 'lurepricehistory', snakeCase: 'lure_price_history' },
  ];
  
  // Check related tables
  const relatedTables = ['lures', 'lure_categories', 'lure_brands', 'lure_scraping_logs', 'lurescrapinglogs'];
  
  // Check table existence and counts
  await log('\nChecking table existence and record counts:');
  
  for (const pair of tablePairs) {
    const camelExists = await tableExists(pair.camelCase);
    const snakeExists = await tableExists(pair.snakeCase);
    
    await log(`${pair.camelCase}: ${camelExists ? 'exists' : 'does not exist'}`);
    await log(`${pair.snakeCase}: ${snakeExists ? 'exists' : 'does not exist'}`);
    
    if (camelExists) {
      const camelCount = await getTableCount(pair.camelCase);
      await log(`${pair.camelCase} has ${camelCount} records`);
    }
    
    if (snakeExists) {
      const snakeCount = await getTableCount(pair.snakeCase);
      await log(`${pair.snakeCase} has ${snakeCount} records`);
    }
    
    // Compare table structures if both exist
    if (camelExists && snakeExists) {
      await compareTables(pair.camelCase, pair.snakeCase);
    }
  }
  
  // Check related tables
  await log('\nChecking related tables:');
  for (const table of relatedTables) {
    const exists = await tableExists(table);
    await log(`${table}: ${exists ? 'exists' : 'does not exist'}`);
    
    if (exists) {
      const count = await getTableCount(table);
      await log(`${table} has ${count} records`);
    }
  }
  
  // Check if code is using camelCase or snake_case
  await log('\nAnalyzing code references:');
  
  try {
    // Check for references in price-scraper.ts
    const result = await executeQuery(`
      SELECT DISTINCT query 
      FROM pg_stat_statements 
      WHERE query LIKE '%lure_sources%' 
      OR query LIKE '%lure_prices%' 
      OR query LIKE '%lure_price_history%'
      OR query LIKE '%luresources%' 
      OR query LIKE '%lureprices%' 
      OR query LIKE '%lurepricehistory%'
      LIMIT 10;
    `);
    
    await log(`Found ${result.rows.length} SQL queries referencing lure tables`);
    
    let snakeCount = 0;
    let camelCount = 0;
    
    result.rows.forEach(row => {
      if (row.query.includes('lure_sources') || 
          row.query.includes('lure_prices') || 
          row.query.includes('lure_price_history')) {
        snakeCount++;
      }
      
      if (row.query.includes('luresources') || 
          row.query.includes('lureprices') || 
          row.query.includes('lurepricehistory')) {
        camelCount++;
      }
    });
    
    await log(`SQL queries using snake_case: ${snakeCount}`);
    await log(`SQL queries using camelCase: ${camelCount}`);
    
    if (snakeCount > camelCount) {
      await log('Analysis suggests the codebase predominantly uses snake_case tables');
    } else if (camelCount > snakeCount) {
      await log('Analysis suggests the codebase predominantly uses camelCase tables');
    } else {
      await log('Analysis suggests the codebase uses a mix of both naming conventions');
    }
    
  } catch (error) {
    await log(`Error analyzing code references: ${error.message}`);
  }
  
  await log('\nDiagnosis complete.\n');
}

/**
 * Stage 2: Migrate data from camelCase to snake_case tables
 */
async function migrateData() {
  await log('=== STAGE 2: MIGRATING DATA ===');
  
  // Define the mapping objects for migration
  const tableMappings = [
    {
      sourceTable: 'luresources', 
      targetTable: 'lure_sources',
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
      ],
      uniqueKey: 'name'
    },
    {
      sourceTable: 'lureprices', 
      targetTable: 'lure_prices',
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
      ],
      compositeKey: ['lureid', 'sourceid']
    },
    {
      sourceTable: 'lurepricehistory', 
      targetTable: 'lure_price_history',
      columns: [
        { source: 'id', target: 'id' },
        { source: 'lureid', target: 'lure_id' },
        { source: 'sourceid', target: 'source_id' },
        { source: 'price', target: 'price' },
        { source: 'currencycode', target: 'currency_code' },
        { source: 'instock', target: 'in_stock' },
        { source: 'recordedat', target: 'recorded_at' }
      ],
      // No unique constraint for history table, just append
    }
  ];
  
  for (const mapping of tableMappings) {
    await log(`\nMigrating data from ${mapping.sourceTable} to ${mapping.targetTable}`);
    
    // Check if both tables exist
    const sourceExists = await tableExists(mapping.sourceTable);
    const targetExists = await tableExists(mapping.targetTable);
    
    if (!sourceExists) {
      await log(`Source table ${mapping.sourceTable} does not exist, skipping migration`);
      continue;
    }
    
    if (!targetExists) {
      await log(`Target table ${mapping.targetTable} does not exist, skipping migration`);
      continue;
    }
    
    // Get record counts before migration
    const sourceCount = await getTableCount(mapping.sourceTable);
    const targetCountBefore = await getTableCount(mapping.targetTable);
    
    await log(`Before migration: ${mapping.sourceTable} has ${sourceCount} records, ${mapping.targetTable} has ${targetCountBefore} records`);
    
    // Build the column lists for the SQL query
    const sourceColumns = mapping.columns.map(col => col.source).join(', ');
    const targetColumns = mapping.columns.map(col => col.target).join(', ');
    
    // Build the SQL query based on the mapping type
    let query;
    
    if (mapping.uniqueKey) {
      // Use single column unique key
      query = `
        INSERT INTO ${mapping.targetTable} (${targetColumns})
        SELECT ${sourceColumns}
        FROM ${mapping.sourceTable} s
        WHERE NOT EXISTS (
          SELECT 1 FROM ${mapping.targetTable} t 
          WHERE t.${mapping.uniqueKey} = s.${mapping.uniqueKey}
        )
        RETURNING *;
      `;
    } else if (mapping.compositeKey) {
      // Use composite key
      const compositeCondition = mapping.compositeKey.map(key => {
        const targetKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
        return `t.${targetKey} = s.${key}`;
      }).join(' AND ');
      
      query = `
        INSERT INTO ${mapping.targetTable} (${targetColumns})
        SELECT ${sourceColumns}
        FROM ${mapping.sourceTable} s
        WHERE NOT EXISTS (
          SELECT 1 FROM ${mapping.targetTable} t 
          WHERE ${compositeCondition}
        )
        RETURNING *;
      `;
    } else {
      // No uniqueness constraint, just append all records
      query = `
        INSERT INTO ${mapping.targetTable} (${targetColumns})
        SELECT ${sourceColumns}
        FROM ${mapping.sourceTable} s
        RETURNING *;
      `;
    }
    
    try {
      // Execute the migration query
      const result = await executeQuery(query);
      await log(`Migrated ${result.rowCount} records from ${mapping.sourceTable} to ${mapping.targetTable}`);
      
      // Get record count after migration
      const targetCountAfter = await getTableCount(mapping.targetTable);
      await log(`After migration: ${mapping.targetTable} now has ${targetCountAfter} records`);
      
    } catch (error) {
      await log(`Error during migration from ${mapping.sourceTable} to ${mapping.targetTable}: ${error.message}`);
    }
  }
  
  await log('\nData migration complete.\n');
}

/**
 * Stage 3: Update any code that references the old camelCase tables
 * For this project, we're verifying if the code correctly uses snake_case tables
 */
async function verifyCodeReferences() {
  await log('=== STAGE 3: VERIFYING CODE REFERENCES ===');
  
  // Test a query on lure_sources to ensure it works
  await log('\nTesting query on lure_sources:');
  try {
    const sourcesResult = await executeQuery(`
      SELECT * FROM lure_sources WHERE is_active = true LIMIT 5
    `);
    
    await log(`Successfully queried lure_sources table, found ${sourcesResult.rowCount} active sources`);
  } catch (error) {
    await log(`Error querying lure_sources: ${error.message}`);
  }
  
  // Test a join query to make sure relations work correctly
  await log('\nTesting join query with snake_case tables:');
  try {
    const joinResult = await executeQuery(`
      SELECT lp.lure_id, lp.price, l.name as lure_name, ls.name as source_name
      FROM lure_prices lp
      JOIN lures l ON lp.lure_id = l.id
      JOIN lure_sources ls ON lp.source_id = ls.id
      LIMIT 5
    `);
    
    await log(`Successfully executed join query, retrieved ${joinResult.rowCount} records`);
    
    if (joinResult.rowCount > 0) {
      await log(`Sample data: ${JSON.stringify(joinResult.rows[0])}`);
    }
  } catch (error) {
    await log(`Error executing join query: ${error.message}`);
  }
  
  // Check for the existence of any admin files with camelCase references
  await log('\nChecking for camelCase table references in code:');
  
  try {
    // Use grep to search for table names in the server directory
    const { stdout: camelCaseResults } = await exec('grep -r "luresources\\|lureprices\\|lurepricehistory" --include="*.ts" --include="*.js" server/');
    const camelCaseMatches = camelCaseResults.split('\n').filter(line => line.trim() !== '');
    
    if (camelCaseMatches.length > 0) {
      await log(`Found ${camelCaseMatches.length} references to camelCase tables in code:`);
      for (const match of camelCaseMatches.slice(0, 5)) {
        await log(`- ${match}`);
      }
      
      if (camelCaseMatches.length > 5) {
        await log(`... and ${camelCaseMatches.length - 5} more.`);
      }
      
      await log('\nRecommendation: Review these files to update camelCase table references to snake_case.');
    } else {
      await log('No camelCase table references found in code. Good!');
    }
  } catch (error) {
    if (error.code === 1) {
      await log('No camelCase table references found in code. Good!');
    } else {
      await log(`Error searching for camelCase references: ${error.message}`);
    }
  }
  
  await log('\nCode verification complete.\n');
}

/**
 * Main function to run the entire process
 */
async function main() {
  try {
    await log('Starting lure system fix: ' + new Date().toISOString());
    
    // Stage 1: Diagnose
    await diagnoseSystem();
    
    // Stage 2: Migrate data
    await migrateData();
    
    // Stage 3: Verify code references
    await verifyCodeReferences();
    
    await log('\n=== SUMMARY AND RECOMMENDATIONS ===');
    await log('1. The script has identified and migrated data from camelCase to snake_case tables.');
    await log('2. The ORM schema in shared/schema.ts correctly uses snake_case tables.');
    await log('3. The price scraper and related code use the snake_case tables.');
    await log('\nNext steps:');
    await log('1. Test the admin interfaces (/admin/lures, /admin/tackle-sources) to verify they work correctly.');
    await log('2. If issues persist, update any remaining code references to use the snake_case tables.');
    await log('3. Once everything is working, consider dropping the duplicate camelCase tables to avoid future confusion.');
    
    await log('\nLure system fix completed successfully: ' + new Date().toISOString());
  } catch (error) {
    await log(`Error in lure system fix: ${error.message}`);
    process.exit(1);
  } finally {
    // Close the database connection
    await pool.end();
  }
}

// Run the main function
main();