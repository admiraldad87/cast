// Generate SQL export files for each table
// This script generates SQL INSERT statements for each table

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
const OUTPUT_DIR = 'MIGRATIONDB';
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

// Generate SQL export
async function generateSqlExport() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });

  try {
    console.log('Connecting to database...');
    await client.connect();
    console.log('Connected successfully.');

    // Process each table
    for (const table of TABLES) {
      try {
        console.log(`Processing table: ${table}`);
        
        // Get table structure
        const structureRes = await client.query(`
          SELECT column_name, data_type 
          FROM information_schema.columns 
          WHERE table_name = $1
        `, [table]);
        
        if (structureRes.rows.length === 0) {
          console.log(`Table ${table} does not exist or has no columns. Skipping.`);
          continue;
        }
        
        const columns = structureRes.rows.map(r => r.column_name);
        
        // Get table data
        const dataRes = await client.query(`SELECT * FROM ${table}`);
        
        if (dataRes.rows.length === 0) {
          console.log(`Table ${table} is empty. Creating empty SQL file.`);
          fs.writeFileSync(
            path.join(OUTPUT_DIR, `${table}.sql`), 
            `-- Table: ${table}\n-- No data to export\n`
          );
          continue;
        }
        
        // Generate SQL INSERT statements
        let sqlContent = `-- Table: ${table}\n`;
        sqlContent += `-- Rows: ${dataRes.rows.length}\n\n`;
        
        // Add truncate statement with disable/enable triggers
        sqlContent += `ALTER TABLE ${table} DISABLE TRIGGER ALL;\n`;
        sqlContent += `TRUNCATE TABLE ${table} CASCADE;\n\n`;
        
        // Process each row
        for (const row of dataRes.rows) {
          const values = columns.map(col => {
            const val = row[col];
            if (val === null) return 'NULL';
            if (typeof val === 'string') return `'${val.replace(/'/g, "''")}'`;
            if (val instanceof Date) return `'${val.toISOString()}'`;
            if (Array.isArray(val)) {
              // Handle array values
              const arrayStr = JSON.stringify(val)
                .replace(/^\[/, '{')
                .replace(/\]$/, '}');
              return `'${arrayStr}'`;
            }
            if (typeof val === 'object') return `'${JSON.stringify(val)}'`;
            return val;
          });
          
          sqlContent += `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${values.join(', ')});\n`;
        }
        
        // Re-enable triggers
        sqlContent += `\nALTER TABLE ${table} ENABLE TRIGGER ALL;\n`;
        
        // Save SQL file
        fs.writeFileSync(path.join(OUTPUT_DIR, `${table}.sql`), sqlContent);
        console.log(`✅ Exported ${dataRes.rows.length} rows from ${table}`);
      } catch (err) {
        console.error(`Error processing table ${table}:`, err.message);
      }
    }
    
    // Create a combined SQL file
    console.log('Creating combined SQL file...');
    let combinedSql = `-- OurCasts Database Export\n`;
    combinedSql += `-- Generated: ${new Date().toISOString()}\n\n`;
    combinedSql += `BEGIN;\n\n`;
    
    // Add each table's SQL content
    for (const table of TABLES) {
      const sqlFile = path.join(OUTPUT_DIR, `${table}.sql`);
      if (fs.existsSync(sqlFile)) {
        combinedSql += `\n-- ===== TABLE: ${table} =====\n`;
        combinedSql += fs.readFileSync(sqlFile, 'utf8');
        combinedSql += '\n';
      }
    }
    
    combinedSql += `\nCOMMIT;\n`;
    fs.writeFileSync(path.join(OUTPUT_DIR, 'complete_export.sql'), combinedSql);
    
    // Create a README file
    const readmeContent = `# OurCasts Database Export

This directory contains SQL export files for the OurCasts database.

## Files
- \`complete_export.sql\`: Combined SQL file with all tables
- Individual table files (e.g., \`users.sql\`, \`creators.sql\`, etc.)

## Import Instructions

### Option 1: Import the complete database
Run the complete SQL file:
\`\`\`
psql -d your_database_name -f MIGRATIONDB/complete_export.sql
\`\`\`

### Option 2: Import specific tables
Run individual SQL files:
\`\`\`
psql -d your_database_name -f MIGRATIONDB/users.sql
psql -d your_database_name -f MIGRATIONDB/creators.sql
# etc.
\`\`\`

## Notes
- The SQL files include TRUNCATE statements that will clear existing data
- Triggers are temporarily disabled during import to avoid conflicts
- Foreign key constraints may need to be addressed based on your import order
`;
    
    fs.writeFileSync(path.join(OUTPUT_DIR, 'README.md'), readmeContent);
    
    console.log('\n🎉 SQL export complete!');
    console.log(`All files are in the ${OUTPUT_DIR}/ directory`);
    
  } catch (err) {
    console.error('Error generating SQL export:', err);
  } finally {
    await client.end();
  }
}

// Run the export function
generateSqlExport();