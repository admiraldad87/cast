import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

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

  // Check if tar is available, if not use a different approach
  let tarAvailable = true;
  try {
    execSync('which tar', { stdio: 'ignore' });
  } catch (error) {
    tarAvailable = false;
  }

  if (tarAvailable) {
    // Create the compressed archive using tar
    console.log('🗜️  Compressing files with tar...');
    execSync(`tar -czf ${archiveName} MIGRATIONDB/`, { stdio: 'inherit' });
  } else {
    // Fallback: Create a simple zip using Node.js built-in
    console.log('🗜️  Creating archive using Node.js...');
    const archiver = await import('archiver').then(m => m.default);
    const output = fs.createWriteStream(archiveName.replace('.tar.gz', '.zip'));
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', function() {
      console.log(`Archive created: ${archive.pointer()} total bytes`);
    });

    archive.on('error', function(err) {
      throw err;
    });

    archive.pipe(output);
    archive.directory('MIGRATIONDB/', false);
    await archive.finalize();
  }

  // Get file size
  const finalArchiveName = tarAvailable ? archiveName : archiveName.replace('.tar.gz', '.zip');
  const stats = fs.statSync(finalArchiveName);
  const fileSizeInMB = (stats.size / (1024 * 1024)).toFixed(2);

  console.log('\n✅ Archive created successfully!');
  console.log(`📁 File: ${finalArchiveName}`);
  console.log(`📊 Size: ${fileSizeInMB} MB`);
  console.log('\n📋 Archive contains:');
  console.log('   • All SQL export files (MIGRATIONDB/*.sql)');
  console.log('   • All JSON export files (MIGRATIONDB/json/*.json)');
  console.log('   • Complete export file (complete_export.sql)');
  console.log('   • README files with import instructions');

  console.log('\n📥 To download:');
  console.log('   1. Right-click the file in Replit\'s file explorer');
  console.log('   2. Select "Download"');
  console.log(`   3. File: ${finalArchiveName}`);

} catch (error) {
  console.error('❌ Error creating archive:', error.message);
  
  // Fallback: Just create a simple directory listing for manual download
  console.log('\n📂 Archive creation failed, but you can download files manually:');
  console.log('\n📁 Available files in MIGRATIONDB/:');
  
  try {
    const files = fs.readdirSync('MIGRATIONDB/', { recursive: true });
    files.forEach(file => {
      const filePath = path.join('MIGRATIONDB', file);
      const stats = fs.statSync(filePath);
      if (stats.isFile()) {
        const sizeKB = (stats.size / 1024).toFixed(1);
        console.log(`   • ${file} (${sizeKB} KB)`);
      }
    });
    
    console.log('\n💡 You can download the entire MIGRATIONDB folder:');
    console.log('   1. Right-click "MIGRATIONDB" folder in file explorer');
    console.log('   2. Select "Download"');
    
  } catch (listError) {
    console.error('❌ Could not list files:', listError.message);
  }
}