/**
 * Deploy script for Replit Deployments
 * This will be called when you click the "Deploy" button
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

console.log('🚀 Starting deployment build process...');

// Clean up existing dist
if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true, force: true });
}

// Ensure dist directories exist
fs.mkdirSync(distDir, { recursive: true });
fs.mkdirSync(serverDistDir, { recursive: true });
fs.mkdirSync(publicDir, { recursive: true });

try {
  // Run the build command
  console.log('🔨 Building project for deployment...');
  
  // Build frontend (client)
  console.log('📱 Building frontend...');
  execSync('vite build', { stdio: 'inherit' });
  
  // Build backend with ESM format to match our source code
  console.log('🖥️ Building backend...');
  execSync('esbuild server/**/*.ts --platform=node --packages=external --bundle --format=esm --outdir=dist/server --minify', { stdio: 'inherit' });
  
  // Create main entry point 
  console.log('📝 Creating entry point...');
  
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
  
  // Copy environment variables
  console.log('🔑 Setting up environment...');
  if (fs.existsSync('.env')) {
    fs.copyFileSync('.env', path.join(distDir, '.env'));
  }
  
  // Create simplified package.json with key dependencies
  console.log('📦 Preparing package.json for deployment...');
  
  const deployPkg = {
    name: "our-casts",
    version: "1.0.0",
    main: "index.js",
    type: "module",  // Changed to module for ESM support
    engines: {
      "node": ">=18.0.0"
    },
    scripts: {
      start: "node index.js"
    },
    dependencies: {
      "express": "*",
      "pg": "*",
      "drizzle-orm": "*"
    }
  };
  
  fs.writeFileSync(
    path.join(distDir, 'package.json'),
    JSON.stringify(deployPkg, null, 2)
  );
  
  // Create uploads directory if it doesn't exist
  const uploadsDir = path.join(distDir, 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  
  // Create a basic README file
  const readmeContent = `# OurCasts - Deployment Build

This is an automatically generated deployment build.
Built on: ${new Date().toISOString()}

## Start Command
\`\`\`
node index.js
\`\`\`
`;
  fs.writeFileSync(path.join(distDir, 'README.md'), readmeContent);
  
  console.log('✅ Deployment build complete! Your app is ready to deploy.');
  console.log('🚀 Use the deployment button in Replit to deploy your application.');
  
} catch (error) {
  console.error('❌ Build failed:', error);
  process.exit(1);
}