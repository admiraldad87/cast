/**
 * Build helper script to prepare files for deployment
 */
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Define paths
const distDir = path.join(__dirname, 'dist');
const publicDir = path.join(distDir, 'public');
const serverDistDir = path.join(distDir, 'server');

// Ensure dist directories exist
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

if (!fs.existsSync(serverDistDir)) {
  fs.mkdirSync(serverDistDir, { recursive: true });
}

if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

try {
  // Build frontend
  console.log('🔨 Building frontend...');
  execSync('vite build', { stdio: 'inherit' });
  
  // Build backend
  console.log('🔨 Building backend...');
  execSync('esbuild server/**/*.ts --platform=node --packages=external --bundle --format=esm --outdir=dist/server --minify', { stdio: 'inherit' });
  
  // Create main entry point
  console.log('📝 Creating entry point...');
  const entryPointContent = `
// Entry point for Replit Deployment
import './server/index.js';
`;
  fs.writeFileSync(path.join(distDir, 'index.js'), entryPointContent);
  
  // Make sure our uploads directory exists in the build
  const uploadsDir = path.join(distDir, 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  
  // Copy environment variables
  if (fs.existsSync('.env')) {
    fs.copyFileSync('.env', path.join(distDir, '.env'));
  }

  console.log('✅ Build complete! To start the application, run:');
  console.log('   node dist/index.js');
  
} catch (error) {
  console.error('❌ Build failed:', error);
  process.exit(1);
}