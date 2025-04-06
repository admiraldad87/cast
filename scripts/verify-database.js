// Database Verification Script
// This script verifies the database structure matches the expected schema

const { Client } = require('pg');
require('dotenv').config();

async function verifyDatabase() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });

  try {
    console.log('Connecting to database...');
    await client.connect();
    console.log('Connected successfully.');

    // Check if all expected tables exist
    const expectedTables = [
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

    console.log('\n--- VERIFYING TABLES ---');
    
    const tablesRes = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    
    const existingTables = tablesRes.rows.map(row => row.table_name);
    
    let missingTables = expectedTables.filter(t => !existingTables.includes(t));
    let extraTables = existingTables.filter(t => !expectedTables.includes(t) && !t.startsWith('_') && !t.includes('drizzle'));
    
    if (missingTables.length === 0) {
      console.log('✅ All expected tables exist.');
    } else {
      console.log('❌ Missing tables:');
      missingTables.forEach(t => console.log(`   - ${t}`));
    }
    
    if (extraTables.length > 0) {
      console.log('\nℹ️  Extra tables (not in expected list):');
      extraTables.forEach(t => console.log(`   - ${t}`));
    }
    
    // Check if each table has the expected record count
    console.log('\n--- TABLE RECORD COUNTS ---');
    
    for (const table of existingTables) {
      if (table.startsWith('_') || table.includes('drizzle')) {
        continue;
      }
      
      try {
        const countRes = await client.query(`SELECT COUNT(*) FROM ${table}`);
        const count = parseInt(countRes.rows[0].count);
        
        console.log(`${table}: ${count} records`);
      } catch (err) {
        console.error(`Error counting records in ${table}:`, err.message);
      }
    }
    
    // Check for key foreign key relationships
    console.log('\n--- VERIFYING RELATIONSHIPS ---');
    
    const relationships = [
      { from: 'casts', to: 'creators', fromCol: 'creator_id', toCol: 'id' },
      { from: 'comments', to: 'users', fromCol: 'user_id', toCol: 'id' },
      { from: 'creator_followers', to: 'users', fromCol: 'user_id', toCol: 'id' },
      { from: 'collection_items', to: 'collections', fromCol: 'collection_id', toCol: 'id' },
      { from: 'collection_follows', to: 'users', fromCol: 'user_id', toCol: 'id' }
    ];
    
    for (const rel of relationships) {
      try {
        // Check if both tables exist
        if (!existingTables.includes(rel.from) || !existingTables.includes(rel.to)) {
          console.log(`❌ Cannot verify relationship: ${rel.from}.${rel.fromCol} → ${rel.to}.${rel.toCol} (missing table)`);
          continue;
        }
        
        // Check for orphaned records
        const orphanQuery = `
          SELECT COUNT(*) FROM ${rel.from} f
          LEFT JOIN ${rel.to} t ON f.${rel.fromCol} = t.${rel.toCol}
          WHERE t.${rel.toCol} IS NULL AND f.${rel.fromCol} IS NOT NULL
        `;
        
        const orphanRes = await client.query(orphanQuery);
        const orphanCount = parseInt(orphanRes.rows[0].count);
        
        if (orphanCount === 0) {
          console.log(`✅ Relationship valid: ${rel.from}.${rel.fromCol} → ${rel.to}.${rel.toCol}`);
        } else {
          console.log(`❌ Found ${orphanCount} orphaned records: ${rel.from}.${rel.fromCol} → ${rel.to}.${rel.toCol}`);
        }
      } catch (err) {
        console.error(`Error checking relationship ${rel.from}.${rel.fromCol} → ${rel.to}.${rel.toCol}:`, err.message);
      }
    }
    
    console.log('\n--- DATABASE VERIFICATION COMPLETE ---');
    
  } catch (err) {
    console.error('Error verifying database:', err);
  } finally {
    await client.end();
  }
}

// Run the verification
verifyDatabase();