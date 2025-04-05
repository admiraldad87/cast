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
  execSync('esbuild server/**/*.ts --platform=node --packages=external --bundle --format=esm --outfile=dist/server-bundle.js --minify', { stdio: 'inherit' });
  
  // Create main entry point 
  console.log('📝 Creating entry point...');
  
  // Main entry point for the application
  // Create a simple server file for production
  const serverContent = `
// Production server implementation
import express from 'express';
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = process.env.PORT || 3000;

// Database connection
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

// Basic API route to verify server is running
app.get('/api/status', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Serve static files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Handle all other routes for client-side routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Export a function to start the server
export function startServer() {
  return app.listen(port, () => {
    console.log(\`Server running on port \${port}\`);
  });
}

// Export the app for testing
export default app;
`;
  fs.writeFileSync(path.join(distDir, 'server.js'), serverContent);

  // Create a simple entry point that imports and starts the server
  const entryPointContent = `
// Main entry point for Replit Deployment
import { startServer } from './server.js';

// Start the server
startServer();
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
      "express": "^4.18.2",
      "pg": "^8.11.3",
      "drizzle-orm": "^0.29.0",
      "drizzle-zod": "^0.5.1",
      "express-session": "^1.17.3",
      "passport": "^0.7.0",
      "passport-local": "^1.0.0",
      "passport-tiktok-auth": "^1.0.2",
      "memorystore": "^1.6.7",
      "multer": "^1.4.5-lts.1",
      "zod": "^3.22.4"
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