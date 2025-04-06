// Import JSON files to the database
// This script imports JSON data into the database

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
require('dotenv').config();

// Directory with JSON export files
const INPUT_DIR = 'MIGRATIONDB/json';

// Connect to the database
const client = new Client({
  connectionString: process.env.DATABASE_URL
});

// Read a JSON file
async function readJsonFile(filePath) {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error.message);
    return null;
  }
}

// Get all JSON files in the input directory
async function getJsonFiles() {
  const files = fs.readdirSync(INPUT_DIR)
    .filter(file => file.endsWith('.json') && !file.startsWith('_'));
  
  return files.map(file => ({
    tableName: path.basename(file, '.json'),
    filePath: path.join(INPUT_DIR, file)
  }));
}

// Import data to a table
async function importToTable(tableName, data) {
  if (!data || !data.length) {
    console.log(`No data to import for table ${tableName}`);
    return 0;
  }
  
  console.log(`Importing ${data.length} records to ${tableName}...`);
  
  try {
    // Begin transaction
    await client.query('BEGIN');
    
    // Disable triggers temporarily
    await client.query(`ALTER TABLE ${tableName} DISABLE TRIGGER ALL`);
    
    // Truncate the table
    await client.query(`TRUNCATE TABLE ${tableName} CASCADE`);
    
    let importedCount = 0;
    
    // Process each record
    for (const record of data) {
      const columns = Object.keys(record);
      const values = Object.values(record).map(val => {
        if (val === null) return 'NULL';
        if (typeof val === 'string') return `'${val.replace(/'/g, "''")}'`;
        if (val instanceof Date) return `'${val.toISOString()}'`;
        if (Array.isArray(val)) {
          // Handle PostgreSQL array format
          const arrayStr = JSON.stringify(val)
            .replace(/^\[/, '{')
            .replace(/\]$/, '}');
          return `'${arrayStr}'`;
        }
        if (typeof val === 'object') return `'${JSON.stringify(val)}'`;
        return val;
      });
      
      // Insert the record
      const query = `
        INSERT INTO ${tableName} (${columns.join(', ')})
        VALUES (${values.map((_, i) => `$${i + 1}`).join(', ')})
      `;
      
      await client.query(query, values);
      importedCount++;
    }
    
    // Re-enable triggers
    await client.query(`ALTER TABLE ${tableName} ENABLE TRIGGER ALL`);
    
    // Commit transaction
    await client.query('COMMIT');
    
    console.log(`✅ Imported ${importedCount} records to ${tableName}`);
    return importedCount;
  } catch (error) {
    // Rollback on error
    await client.query('ROLLBACK');
    console.error(`Error importing to ${tableName}:`, error.message);
    return 0;
  }
}

// Import all files
async function importAllFiles() {
  console.log('Starting database import from JSON...');
  
  try {
    await client.connect();
    
    // Check connection
    const testRes = await client.query('SELECT NOW()');
    console.log('Database connection successful:', testRes.rows[0].now);
    
    // Get metadata if it exists
    const metadataPath = path.join(INPUT_DIR, '_metadata.json');
    let metadata = null;
    
    if (fs.existsSync(metadataPath)) {
      metadata = await readJsonFile(metadataPath);
      console.log(`Found metadata file with ${metadata.tables.length} tables`);
    }
    
    // Get all JSON files
    const files = await getJsonFiles();
    console.log(`Found ${files.length} JSON files to import`);
    
    // Process tables with dependencies last
    const tableOrder = [
      // Base tables first (no foreign keys)
      'users',
      'creators',
      'categories',
      'menu_items',
      'counties',
      'permissions',
      'site_settings',
      'bass_coins_settings',
      // Tables with dependencies
      'creator_followers',
      'casts',
      'collections',
      'collection_items',
      'collection_follows',
      'comments',
      'comment_votes',
      'award_types',
      'awards',
      'creeks',
      'statistics',
      'blog_categories',
      'blogs',
      'blog_permissions',
      'feature_permissions',
      'page_permissions',
      'bass_coins_balance',
      'bass_coins_transactions',
      'bass_coins_feature_rewards',
      'creator_verification_requests',
      'notifications'
    ];
    
    // Sort files based on import order
    files.sort((a, b) => {
      const indexA = tableOrder.indexOf(a.tableName);
      const indexB = tableOrder.indexOf(b.tableName);
      if (indexA === -1 && indexB === -1) return 0;
      if (indexA === -1) return 1;
      if (indexB === -1) return -1;
      return indexA - indexB;
    });
    
    // Import tables in order
    let totalImported = 0;
    
    for (const file of files) {
      const data = await readJsonFile(file.filePath);
      const importedCount = await importToTable(file.tableName, data);
      totalImported += importedCount;
    }
    
    console.log('\n🎉 Import complete!');
    console.log(`Imported ${totalImported} records from ${files.length} tables`);
    
  } catch (error) {
    console.error('Error during import:', error.message);
  } finally {
    await client.end();
  }
}

// Run the import function
importAllFiles();