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
  execSync('esbuild server/**/*.ts --platform=node --packages=external --bundle --format=esm --outfile=dist/server-bundle.js --minify', { stdio: 'inherit' });
  
  // Create main entry point 
  console.log('📝 Creating entry points...');
  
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
  
  // Also create a package.json in the dist folder
  const packageJson = {
    "name": "our-casts",
    "version": "1.0.0",
    "main": "index.js",
    "type": "module",  // Changed to module for ESM support
    "dependencies": {
      // Add critical runtime dependencies here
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