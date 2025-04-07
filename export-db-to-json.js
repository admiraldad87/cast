// Generate JSON export files for each table
// This script exports each database table to a JSON file

import fs from 'fs';
import path from 'path';
import pkg from 'pg';
const { Client } = pkg;
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

// Setup ES Module environment
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure environment
dotenv.config();

// Create output directory
const OUTPUT_DIR = 'MIGRATIONDB/json';
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// List of all tables to export
const TABLES = [
  'users',
  'creators',
  'creator_followers',
  'categories',
  'casts',
  'collections',
  'collection_follows',
  'collection_items',
  'comments',
  'comment_votes',
  'award_types',
  'awards',
  'menu_items',
  'counties',
  'creeks',
  'statistics',
  'blogs',
  'blog_permissions',
  'blog_categories',
  'permissions',
  'feature_permissions',
  'page_permissions',
  'bass_coins_balance',
  'bass_coins_transactions',
  'bass_coins_settings',
  'bass_coins_feature_rewards',
  'creator_verification_requests',
  'notifications',
  'site_settings'
];

// Get all data from a table
async function getTableData(tableName) {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });

  try {
    await client.connect();
    
    // Check if table exists
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = $1
      )
    `, [tableName]);
    
    if (!tableCheck.rows[0].exists) {
      console.log(`Table ${tableName} does not exist. Skipping.`);
      return null;
    }
    
    // Get table structure
    const structureRes = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = $1
    `, [tableName]);
    
    // Get table data
    const dataRes = await client.query(`SELECT * FROM ${tableName}`);
    
    return {
      structure: structureRes.rows,
      data: dataRes.rows,
    };
  } catch (error) {
    console.error(`Error getting data from ${tableName}:`, error.message);
    return null;
  } finally {
    await client.end();
  }
}

// Save data to a JSON file
async function saveToJsonFile(data, fileName) {
  const filePath = path.join(OUTPUT_DIR, fileName);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  console.log(`Saved ${fileName}`);
}

// Export all tables
async function exportAllTables() {
  console.log('Starting database export to JSON...');
  
  // Create metadata file
  const metadata = {
    exportDate: new Date().toISOString(),
    tables: [],
    totalRecords: 0
  };
  
  // Process each table
  for (const table of TABLES) {
    try {
      console.log(`Processing table: ${table}`);
      const tableData = await getTableData(table);
      
      if (!tableData) {
        continue;
      }
      
      // Save table data to JSON
      await saveToJsonFile(tableData.data, `${table}.json`);
      
      // Update metadata
      metadata.tables.push({
        name: table,
        records: tableData.data.length,
        structure: tableData.structure
      });
      
      metadata.totalRecords += tableData.data.length;
      
    } catch (error) {
      console.error(`Error exporting ${table}:`, error.message);
    }
  }
  
  // Save metadata
  await saveToJsonFile(metadata, '_metadata.json');
  
  // Create README
  const readmeContent = `# OurCasts Database Export (JSON)

This directory contains JSON export files for the OurCasts database.

## Files
- \`_metadata.json\`: Export metadata and table structure
- Individual table files (e.g., \`users.json\`, \`creators.json\`, etc.)

## Import Instructions

Use the companion script \`import-json-to-db.js\` to import this data into a new database.

## Export Statistics
- Export Date: ${metadata.exportDate}
- Total Tables: ${metadata.tables.length}
- Total Records: ${metadata.totalRecords}

## Table Summary
${metadata.tables.map(t => `- ${t.name}: ${t.records} records`).join('\n')}
`;
  
  fs.writeFileSync(path.join(OUTPUT_DIR, 'README.md'), readmeContent);
  
  console.log('\n🎉 JSON export complete!');
  console.log(`Exported ${metadata.tables.length} tables with ${metadata.totalRecords} total records`);
  console.log(`All files are in the ${OUTPUT_DIR}/ directory`);
}

// Run the export function
exportAllTables();