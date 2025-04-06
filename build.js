/**
 * Build helper script to prepare files for deployment
 * This script uses CommonJS format for better compatibility
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Define paths
const distDir = path.join(__dirname, 'dist');
const publicDir = path.join(distDir, 'public');
const serverDir = path.join(distDir, 'server');

// Clean up and ensure dist directories exist
console.log('🧹 Cleaning up previous build...');
if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true, force: true });
}

fs.mkdirSync(distDir, { recursive: true });
fs.mkdirSync(publicDir, { recursive: true });
fs.mkdirSync(serverDir, { recursive: true });

try {
  // Build frontend
  console.log('🔨 Building frontend...');
  execSync('vite build', { stdio: 'inherit' });
  
  // Build backend with CommonJS format for better compatibility
  console.log('🔨 Building backend...');
  execSync('esbuild server/**/*.ts --platform=node --packages=external --format=cjs --outdir=dist/server --minify --bundle', { stdio: 'inherit' });
  
  // Build the entry point as index.js
  console.log('🔨 Building entry point...');
  execSync('esbuild server/entry.ts --platform=node --packages=external --format=cjs --outfile=dist/server/index.js --minify --bundle', { stdio: 'inherit' });
  
  // Verify server files exist
  console.log('✅ Verifying server files...');
  if (!fs.existsSync(path.join(distDir, 'server', 'index.js'))) {
    throw new Error('Server index.js was not created properly');
  }
  
  // Create entry point index.js
  console.log('📝 Creating entry point...');
  const indexContent = `// Main entry point for production deployment
// Sets up environment and starts server with proper error handling

// Enable debug mode with environment variable DEBUG=true
const DEBUG = process.env.DEBUG === 'true';

// Set production mode if not specified
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
}

// Show debug information if enabled
if (DEBUG) {
  console.log('==================================');
  console.log('DEBUGGING MODE ENABLED');
  console.log('Node version:', process.version);
  console.log('Environment:', process.env.NODE_ENV);
  console.log('Working directory:', process.cwd());
  console.log('Files in current directory:');
  const fs = require('fs');
  fs.readdirSync('.').forEach(file => console.log('  - ' + file));
  console.log('Files in server directory:');
  try {
    fs.readdirSync('./server').forEach(file => console.log('  - server/' + file));
  } catch (e) {
    console.log('  Error reading server directory:', e.message);
  }
  console.log('==================================');
}

// Verify database connection
if (DEBUG) {
  console.log('Database URL:', process.env.DATABASE_URL ? 'Set' : 'Not set');
  if (!process.env.DATABASE_URL) {
    console.warn('WARNING: DATABASE_URL environment variable is not set!');
  }
}

try {
  // Set PORT if not already defined
  if (!process.env.PORT) {
    process.env.PORT = '5000';
  }
  
  console.log('Loading server module...');
  
  // Load the server module
  const server = require('./server/index.js');
  
  if (DEBUG) {
    console.log('Server module loaded successfully');
    console.log('Server module contents:', Object.keys(server));
    if (server.default) {
      console.log('Default export contents:', Object.keys(server.default));
    }
  }
  
  // Try to start the server using different export patterns
  if (server && typeof server.startServer === 'function') {
    console.log('Starting server using named export...');
    server.startServer().catch(err => {
      console.error('Server failed to start:', err);
      process.exit(1);
    });
  } else if (server && server.default && typeof server.default.startServer === 'function') {
    console.log('Starting server using default export...');
    server.default.startServer().catch(err => {
      console.error('Server failed to start:', err);
      process.exit(1);
    });
  } else {
    console.error('Error: Could not find startServer function in server module');
    console.log('Available exports:', Object.keys(server));
    process.exit(1);
  }
} catch (err) {
  console.error('Failed to start server:', err);
  console.error(err.stack);
  process.exit(1);
}
`;
  fs.writeFileSync(path.join(distDir, 'index.js'), indexContent);

  // Create package.json
  console.log('📦 Creating package.json...');
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  
  // Create a simplified package.json for deployment
  const deployPkg = {
    name: pkg.name,
    version: pkg.version,
    main: "index.js",
    scripts: {
      start: "node index.js"
    },
    engines: {
      "node": ">=18.0.0"  // Specify a minimum Node.js version
    },
    dependencies: {}
  };
  
  // Copy only the dependencies we need for production
  const prodDeps = [
    // Server and middleware
    "express", "express-session", "express-rate-limit",
    "multer", "memorystore", "cors",
    
    // Database
    "pg", "drizzle-orm", "drizzle-zod", 
    
    // Authentication
    "passport", "passport-local", "passport-oauth2", "passport-tiktok-auth",
    
    // Utilities
    "zod", "cron", "date-fns", "node-fetch", "sharp", 
    "nodemailer", "ws", "fs", "path", 
    
    // Optional dependencies that may be needed at runtime
    "bufferutil", "ioredis", "redis"
  ];
  
  for (const dep of prodDeps) {
    if (pkg.dependencies[dep]) {
      deployPkg.dependencies[dep] = pkg.dependencies[dep];
    }
  }
  
  fs.writeFileSync(
    path.join(distDir, 'package.json'),
    JSON.stringify(deployPkg, null, 2)
  );
  
  // Copy uploads directory
  console.log('📂 Copying uploads directory...');
  const uploadsDir = path.join(__dirname, 'uploads');
  const distUploadsDir = path.join(distDir, 'uploads');
  
  if (fs.existsSync(uploadsDir)) {
    fs.mkdirSync(distUploadsDir, { recursive: true });
    fs.readdirSync(uploadsDir).forEach(file => {
      fs.copyFileSync(
        path.join(uploadsDir, file),
        path.join(distUploadsDir, file)
      );
    });
  }
  
  // Helper function to copy directories recursively
  function copyDir(src, dest) {
    // Create destination directory if it doesn't exist
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    
    // Read source directory
    const entries = fs.readdirSync(src, { withFileTypes: true });
    
    // Copy each entry
    for (const entry of entries) {
      const srcPath = path.join(src, entry.name);
      const destPath = path.join(dest, entry.name);
      
      // If directory, copy recursively
      if (entry.isDirectory()) {
        copyDir(srcPath, destPath);
      } else {
        // Copy file
        fs.copyFileSync(srcPath, destPath);
      }
    }
  }

  // Copy migrations directory for database support
  console.log('📂 Copying migrations directory...');
  const migrationsDir = path.join(__dirname, 'migrations');
  const distMigrationsDir = path.join(distDir, 'migrations');
  
  if (fs.existsSync(migrationsDir)) {
    copyDir(migrationsDir, distMigrationsDir);
  }
  
  // Copy shared directory with schema types
  console.log('📂 Copying shared directory...');
  const sharedDir = path.join(__dirname, 'shared');
  const distSharedDir = path.join(distDir, 'shared');
  
  if (fs.existsSync(sharedDir)) {
    copyDir(sharedDir, distSharedDir);
  }
  
  // Copy db directory with schema
  console.log('📂 Copying db directory...');
  const dbDir = path.join(__dirname, 'db');
  const distDbDir = path.join(distDir, 'db');
  
  if (fs.existsSync(dbDir)) {
    copyDir(dbDir, distDbDir);
  }
  
  // Copy environment variables
  console.log('🔑 Copying environment variables...');
  if (fs.existsSync('.env')) {
    fs.copyFileSync('.env', path.join(distDir, '.env'));
  }

  console.log('✅ Build complete!');
  
} catch (error) {
  console.error('❌ Build failed:', error);
  process.exit(1);
}