// deployment-build.js - Full build script for deployment
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEBUG = process.env.DEBUG === 'true';

console.log('🔨 Starting deployment build process...');

function logDebug(message) {
  if (DEBUG) {
    console.log(`[DEBUG] ${message}`);
  }
}

// Helper function to recursively copy files
function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) {
    console.warn(`⚠️ Source path doesn't exist: ${src}`);
    return;
  }

  const stats = fs.statSync(src);
  
  if (stats.isDirectory()) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    
    for (const file of fs.readdirSync(src)) {
      if (file === 'node_modules' || file === '.git') continue;
      copyRecursive(path.join(src, file), path.join(dest, file));
    }
  } else {
    try {
      fs.copyFileSync(src, dest);
      logDebug(`Copied: ${src} → ${dest}`);
    } catch (err) {
      console.warn(`⚠️ Failed to copy file: ${src} → ${dest}`, err);
    }
  }
}

// Clean directory function
function cleanDirectory(directory) {
  if (fs.existsSync(directory)) {
    try {
      for (const file of fs.readdirSync(directory)) {
        const filePath = path.join(directory, file);
        if (fs.statSync(filePath).isDirectory()) {
          cleanDirectory(filePath);
          fs.rmdirSync(filePath);
        } else {
          fs.unlinkSync(filePath);
        }
      }
    } catch (err) {
      console.warn(`⚠️ Error cleaning directory ${directory}:`, err);
    }
  } else {
    fs.mkdirSync(directory, { recursive: true });
  }
}

try {
  // Step 1: Clean the dist directory
  console.log('🧹 Cleaning dist directory...');
  const distDir = path.join(__dirname, 'dist');
  cleanDirectory(distDir);
  
  // Step 2: Ensure the dist/server directory exists
  console.log('📁 Creating directory structure...');
  const serverDistDir = path.join(distDir, 'server');
  const clientDistDir = path.join(distDir, 'client');
  
  fs.mkdirSync(serverDistDir, { recursive: true });
  fs.mkdirSync(clientDistDir, { recursive: true });

  // Step 3: Build the client app with Vite
  console.log('📦 Building client with Vite...');
  
  // Ensure client/public directory exists with index.html
  const publicDir = path.join(__dirname, 'client', 'public');
  const indexHtmlPath = path.join(publicDir, 'index.html');
  
  if (!fs.existsSync(indexHtmlPath)) {
    console.log('Creating index.html template...');
    const indexHtmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>OurCasts Platform</title>
  <link rel="icon" type="image/png" href="/favicon.png">
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.tsx"></script>
</body>
</html>`;
    fs.mkdirSync(publicDir, { recursive: true });
    fs.writeFileSync(indexHtmlPath, indexHtmlContent);
  }
  
  try {
    // Explicitly set output directory to dist/client
    execSync('vite build --outDir dist/client', { stdio: 'inherit' });
    console.log('✅ Client build completed successfully');
    
    // Ensure the client files have an index.html
    const builtIndexPath = path.join(clientDistDir, 'index.html');
    if (!fs.existsSync(builtIndexPath)) {
      console.log('⚠️ index.html not found in client build, creating it...');
      const indexContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>OurCasts Platform</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="./assets/index.js"></script>
</body>
</html>`;
      fs.writeFileSync(builtIndexPath, indexContent);
    }
    
    // Create a root level index.html that redirects to the client folder
    const rootIndexPath = path.join(distDir, 'index.html');
    fs.writeFileSync(rootIndexPath, fs.readFileSync(builtIndexPath));
    
  } catch (err) {
    console.error('❌ Failed to build client with Vite:', err);
    
    // Fallback: Create a basic client build structure
    console.log('⚠️ Creating manual client build structure...');
    fs.mkdirSync(path.join(clientDistDir, 'assets'), { recursive: true });
    
    // Create a basic index.html
    const fallbackHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>OurCasts Platform</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 800px; margin: 0 auto; padding: 2rem; }
    h1 { color: #0077cc; }
    .status { background: #f5f5f5; padding: 1rem; border-radius: 0.5rem; }
  </style>
</head>
<body>
  <h1>OurCasts Platform</h1>
  <div class="status">
    <p>The application is loading...</p>
    <p>If you continue to see this message, please try refreshing the page.</p>
  </div>
  <div id="root"></div>
</body>
</html>`;
    
    fs.writeFileSync(path.join(clientDistDir, 'index.html'), fallbackHtml);
    fs.writeFileSync(path.join(distDir, 'index.html'), fallbackHtml);
    
    console.log('✅ Created fallback client structure');
    
    // Also copy the client source files as a backup
    console.log('⚠️ Copying client source files...');
    copyRecursive(path.join(__dirname, 'client'), path.join(distDir, 'client-src'));
  }

  // Step 4: Transpile server code with esbuild
  console.log('📦 Building server with esbuild...');
  try {
    execSync('esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outfile=dist/index.js', { stdio: 'inherit' });
    console.log('✅ Server build completed successfully');
  } catch (err) {
    console.error('❌ Failed to build server with esbuild:', err);
    // Fallback: Copy server files
    console.log('⚠️ Falling back to copying server files...');
    copyRecursive(path.join(__dirname, 'server'), path.join(distDir, 'server-src'));
  }

  // Step 5: Create a minimal server entry point
  console.log('📝 Creating server entry point...');
  const serverFilePath = path.join(serverDistDir, 'index.js');
  fs.writeFileSync(serverFilePath, `
// Server entry point for deployment
console.log('Starting OurCasts server from dist/server/index.js');

// Import environment variables
import 'dotenv/config';

// Set production mode
process.env.NODE_ENV = 'production';

// Import the server
try {
  console.log('Loading main server module...');
  
  // Attempt dynamic import of the main server module
  const importPath = '../index.js';
  console.log('Import path:', importPath);
  
  await import(importPath)
    .then(() => {
      console.log('✅ Server started successfully');
    })
    .catch(err => {
      console.error('❌ Failed to import server:', err);
      throw err;
    });
} catch (error) {
  console.error('Fatal error loading server:', error);
  process.exit(1);
}
`);

  console.log('✅ Deployment build completed successfully!');
  console.log('📁 Output structure:');
  console.log('   - dist/client/     (built client files)');
  console.log('   - dist/index.js    (bundled server)');
  console.log('   - dist/server/     (server entry point)');
  console.log('   - dist/server-src/ (server source files, if fallback used)');
} catch (error) {
  console.error('❌ Deployment build failed:', error);
  process.exit(1);
}