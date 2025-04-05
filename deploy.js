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

// Ensure dist directory exists
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

try {
  // Run the build command
  console.log('🔨 Building project for deployment...');
  execSync('vite build && esbuild server/**/*.ts --platform=node --packages=external --bundle --format=esm --outdir=dist/server --minify', { stdio: 'inherit' });
  
  // Create main entry point
  console.log('📝 Creating entry point...');
  const entryPointContent = `
// Entry point for Replit Deployment
// This file imports and runs the server
export * from './server/index.js';
import './server/index.js';
`;
  fs.writeFileSync(path.join(distDir, 'index.js'), entryPointContent);
  
  // Copy environment variables
  console.log('🔑 Setting up environment...');
  if (fs.existsSync('.env')) {
    fs.copyFileSync('.env', path.join(distDir, '.env'));
  }
  
  // Copy package.json with only needed production settings
  console.log('📦 Preparing package.json for deployment...');
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  
  const deployPkg = {
    name: pkg.name,
    version: pkg.version,
    type: 'module',
    main: 'index.js',
    scripts: {
      start: 'node index.js'
    },
    dependencies: pkg.dependencies
  };
  
  fs.writeFileSync(
    path.join(distDir, 'package.json'),
    JSON.stringify(deployPkg, null, 2)
  );
  
  // Create informational README
  const readmeContent = `# ${pkg.name} - Deployment Build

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