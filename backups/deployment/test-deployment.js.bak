/**
 * Test script to verify the deployment build
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, 'dist');

console.log('🔍 Verifying deployment build...');

// Check if dist directory exists
if (!fs.existsSync(distDir)) {
  console.error('❌ dist directory does not exist');
  process.exit(1);
}

// Check for critical files
const requiredFiles = [
  'index.js',
  'server.js',
  'package.json',
  'public/index.html',
  '.env'
];

for (const file of requiredFiles) {
  const filePath = path.join(distDir, file);
  if (!fs.existsSync(filePath)) {
    console.error(`❌ Required file missing: ${file}`);
    process.exit(1);
  }
  console.log(`✅ Found ${file}`);
}

// Check package.json content
const packageJson = JSON.parse(fs.readFileSync(path.join(distDir, 'package.json'), 'utf8'));
if (packageJson.type !== 'module') {
  console.error('❌ package.json is not configured for ES modules');
  process.exit(1);
}

if (!packageJson.dependencies || !packageJson.dependencies.express) {
  console.error('❌ package.json missing critical dependencies');
  process.exit(1);
}

// Verify entry point content
const indexContent = fs.readFileSync(path.join(distDir, 'index.js'), 'utf8');
if (!indexContent.includes('import') || !indexContent.includes('startServer')) {
  console.error('❌ index.js is not properly configured');
  process.exit(1);
}

console.log('✅ Deployment build verification successful!');
console.log('🚀 Your application is ready to be deployed.');