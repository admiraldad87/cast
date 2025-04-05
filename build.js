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

// Clean up and ensure dist directories exist
console.log('🧹 Cleaning up previous build...');
if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true, force: true });
}

fs.mkdirSync(distDir, { recursive: true });
fs.mkdirSync(serverDistDir, { recursive: true });
fs.mkdirSync(publicDir, { recursive: true });

try {
  // Build frontend
  console.log('🔨 Building frontend...');
  execSync('vite build', { stdio: 'inherit' });
  
  // Build backend with ESM format to match our source code
  console.log('🔨 Building backend...');
  execSync('esbuild server/**/*.ts --platform=node --packages=external --bundle --format=esm --outdir=dist/server --minify', { stdio: 'inherit' });
  
  // Create main entry point 
  console.log('📝 Creating entry points...');
  
  // First, ensure the server module exports properly
  const serverWrapperContent = `
// Wrapper to ensure compatibility
import serverModule from './index.js';
export default serverModule;
`;
  fs.writeFileSync(path.join(serverDistDir, 'server-wrapper.js'), serverWrapperContent);
  
  // Main entry point - supports both ESM and CommonJS
  const entryPointContent = `
// Entry point for Replit Deployment
// Dynamic import for ESM compatibility
import('./server/index.js').catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
`;
  fs.writeFileSync(path.join(distDir, 'index.js'), entryPointContent);
  
  // Also create a package.json in the dist folder
  const packageJson = {
    "name": "our-casts",
    "version": "1.0.0",
    "main": "index.js",
    "type": "module",  // Changed to module for ESM support
    "dependencies": {
      // Add critical runtime dependencies here
      "express": "*",
      "pg": "*",
      "drizzle-orm": "*"
    }
  };
  
  fs.writeFileSync(
    path.join(distDir, 'package.json'), 
    JSON.stringify(packageJson, null, 2)
  );
  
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