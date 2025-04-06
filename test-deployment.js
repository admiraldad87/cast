/**
 * Test script to verify the deployment build
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const distDir = path.join(__dirname, 'dist');

console.log('🔍 Testing deployment build...');

// Check if dist directory exists
if (!fs.existsSync(distDir)) {
  console.error('❌ Dist directory does not exist. Run build.js first.');
  process.exit(1);
}

// List of required files and directories
const required = [
  { path: 'index.js', type: 'file', description: 'Main entry point' },
  { path: 'package.json', type: 'file', description: 'Package manifest' },
  { path: 'public', type: 'dir', description: 'Static assets directory' },
  { path: 'public/index.html', type: 'file', description: 'Main HTML file' },
  { path: 'server', type: 'dir', description: 'Server code directory' },
  { path: 'uploads', type: 'dir', description: 'Uploads directory' }
];

let hasErrors = false;

// Check each required item
for (const item of required) {
  const itemPath = path.join(distDir, item.path);
  const exists = fs.existsSync(itemPath);
  
  if (!exists) {
    console.error(`❌ Missing ${item.description}: ${item.path}`);
    hasErrors = true;
    continue;
  }
  
  if (item.type === 'file') {
    const stats = fs.statSync(itemPath);
    if (!stats.isFile()) {
      console.error(`❌ ${item.path} exists but is not a file`);
      hasErrors = true;
    } else {
      console.log(`✅ ${item.description} exists`);
    }
  } else if (item.type === 'dir') {
    const stats = fs.statSync(itemPath);
    if (!stats.isDirectory()) {
      console.error(`❌ ${item.path} exists but is not a directory`);
      hasErrors = true;
    } else {
      console.log(`✅ ${item.description} exists`);
    }
  }
}

// Check package.json content
try {
  const packageJsonPath = path.join(distDir, 'package.json');
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  
  // Check for required fields
  if (!packageJson.main) {
    console.error('❌ package.json is missing "main" field');
    hasErrors = true;
  }
  
  if (!packageJson.scripts || !packageJson.scripts.start) {
    console.error('❌ package.json is missing "scripts.start" field');
    hasErrors = true;
  }
  
  // Check dependencies
  const requiredDeps = ["express", "pg", "drizzle-orm"];
  for (const dep of requiredDeps) {
    if (!packageJson.dependencies || !packageJson.dependencies[dep]) {
      console.error(`❌ package.json is missing dependency: ${dep}`);
      hasErrors = true;
    }
  }
  
  console.log('✅ package.json has required fields and dependencies');
  
} catch (error) {
  console.error('❌ Error checking package.json:', error.message);
  hasErrors = true;
}

// Final verdict
if (hasErrors) {
  console.error('❌ Deployment build verification failed.');
  process.exit(1);
} else {
  console.log('✅ Deployment build verification passed!');
}