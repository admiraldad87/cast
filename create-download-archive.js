
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('📦 Creating complete database export archive...');

// Create timestamp for the archive name
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const archiveName = `ourcasts-database-complete-${timestamp}.tar.gz`;

try {
  // Check if MIGRATIONDB directory exists
  if (!fs.existsSync('MIGRATIONDB')) {
    console.error('❌ MIGRATIONDB directory not found. Please run the export scripts first.');
    process.exit(1);
  }

  // Create the compressed archive
  console.log('🗜️  Compressing files...');
  execSync(`tar -czf ${archiveName} MIGRATIONDB/`, { stdio: 'inherit' });

  // Get file size
  const stats = fs.statSync(archiveName);
  const fileSizeInMB = (stats.size / (1024 * 1024)).toFixed(2);

  console.log('\n✅ Archive created successfully!');
  console.log(`📁 File: ${archiveName}`);
  console.log(`📊 Size: ${fileSizeInMB} MB`);
  console.log('\n📋 Archive contains:');
  console.log('   • All SQL export files (MIGRATIONDB/*.sql)');
  console.log('   • All JSON export files (MIGRATIONDB/json/*.json)');
  console.log('   • Complete export file (complete_export.sql)');
  console.log('   • README files with import instructions');
  
  console.log('\n📥 To download:');
  console.log('   1. Right-click the file in Replit\'s file explorer');
  console.log('   2. Select "Download"');
  console.log('   3. Or use the terminal: curl -O <replit-url>/' + archiveName);

} catch (error) {
  console.error('❌ Error creating archive:', error.message);
  process.exit(1);
}
