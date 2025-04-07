// Test deployment script
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🧪 Running deployment test...');

// Test build process
try {
  console.log('📦 Testing build process...');
  execSync('node prepare-deployment.js', { stdio: 'inherit' });
  
  // Check if key files exist
  const requiredFiles = [
    'dist/server/index.js',
    'dist/index.js',
    'dist/client/index.html'
  ];
  
  let allFilesExist = true;
  for (const file of requiredFiles) {
    const filePath = path.join(__dirname, file);
    if (!fs.existsSync(filePath)) {
      console.error(`❌ Required file not found: ${file}`);
      allFilesExist = false;
    } else {
      console.log(`✅ Found required file: ${file}`);
    }
  }
  
  if (!allFilesExist) {
    throw new Error('Some required files are missing, build process may be incomplete');
  }
  
  // Check for client assets
  const clientDir = path.join(__dirname, 'dist/client');
  const clientFiles = fs.readdirSync(clientDir);
  console.log('📁 Client build files:', clientFiles);
  
  // Validate index.html
  const indexHtmlPath = path.join(__dirname, 'dist/client/index.html');
  const indexHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
  if (!indexHtml.includes('<div id="root"></div>')) {
    console.warn('⚠️ index.html may not be properly formed');
  } else {
    console.log('✅ index.html seems valid');
  }
  
  console.log('🎉 Deployment test completed successfully!');
  console.log('');
  console.log('You can now deploy your application using:');
  console.log('  - Deploy button in Replit');
  console.log('  - Or by manually running the deployment process');
  
} catch (error) {
  console.error('❌ Deployment test failed:', error);
  process.exit(1);
}