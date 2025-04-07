// Simple diagnostic script for the OurCasts application (CommonJS version)
const { execSync } = require('child_process');
const { createServer } = require('http');
const path = require('path');
const fs = require('fs');

console.log('🩺 Running OurCasts diagnostics (Simple Version)...');
console.log(`Current working directory: ${process.cwd()}`);
console.log(`Node version: ${process.version}`);
console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);

// Check if port 5000 is available
function checkPortAvailability(port) {
  return new Promise((resolve) => {
    const server = createServer();
    server.once('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.log(`❌ Port ${port} is in use`);
        resolve(false);
      } else {
        console.log(`❌ Error checking port ${port}: ${err.message}`);
        resolve(false);
      }
    });
    
    server.once('listening', () => {
      server.close();
      console.log(`✅ Port ${port} is available`);
      resolve(true);
    });
    
    server.listen(port);
  });
}

// Check if critical files exist
function checkFileExists(filepath, description) {
  try {
    const fullPath = path.resolve(filepath);
    const exists = fs.existsSync(fullPath);
    const status = exists ? '✅' : '❌';
    console.log(`${status} ${description} (${fullPath}): ${exists ? 'Exists' : 'Missing'}`);
    
    if (exists) {
      const stats = fs.statSync(fullPath);
      console.log(`   Size: ${stats.size} bytes, Modified: ${stats.mtime}`);
    }
    
    return exists;
  } catch (err) {
    console.log(`❌ Error checking ${filepath}: ${err.message}`);
    return false;
  }
}

// Main diagnostic function
async function runDiagnostics() {
  console.log('\n🧪 Checking Replit Environment...');
  // Check for Replit environment variables
  const replitVars = {
    REPL_ID: process.env.REPL_ID || 'Not set',
    REPL_OWNER: process.env.REPL_OWNER || 'Not set',
    REPL_LANGUAGE: process.env.REPL_LANGUAGE || 'Not set',
    REPL_SLUG: process.env.REPL_SLUG || 'Not set',
  };
  
  console.log('Replit Environment Variables:');
  Object.entries(replitVars).forEach(([key, value]) => {
    console.log(`- ${key}: ${value}`);
  });
  
  // Check for Replit-specific files
  checkFileExists('.replit', 'Replit configuration');
  checkFileExists('.replit.deploy', 'Replit deployment configuration');
  checkFileExists('replit.nix', 'Replit Nix configuration');
  
  console.log('\n📂 Checking critical files...');
  
  // Check server files
  checkFileExists('server/index.ts', 'Server entry point');
  checkFileExists('server/routes.ts', 'API routes');
  checkFileExists('server/auth.ts', 'Authentication module');
  checkFileExists('server/vite.ts', 'Vite server configuration');
  
  // Check client files
  checkFileExists('client/index.html', 'Client index HTML');
  checkFileExists('client/src/main.tsx', 'Client entry point');
  checkFileExists('client/src/App.tsx', 'Main App component');
  
  // Check configuration files
  checkFileExists('package.json', 'Package configuration');
  checkFileExists('vite.config.ts', 'Vite configuration');
  checkFileExists('.env', 'Environment variables');
  
  console.log('\n🔌 Checking port availability...');
  await checkPortAvailability(5000);
  await checkPortAvailability(5001);
  await checkPortAvailability(5002);
  
  console.log('\n📦 Checking node_modules...');
  const nodeModulesPath = path.resolve('node_modules');
  if (fs.existsSync(nodeModulesPath)) {
    console.log(`✅ node_modules directory exists`);
    
    // Check critical dependencies
    const criticalDeps = ['express', 'react', 'vite', 'typescript'];
    for (const dep of criticalDeps) {
      checkFileExists(`node_modules/${dep}/package.json`, `${dep} dependency`);
    }
  } else {
    console.log(`❌ node_modules directory is missing`);
  }
  
  console.log('\n🌐 Checking environment...');
  // Check PostgreSQL connection (without exposing secrets)
  console.log(`Database URL defined: ${process.env.DATABASE_URL ? '✅ Yes' : '❌ No'}`);
  
  // Check TikTok integration environment
  const tikTokConfigured = 
    process.env.TIKTOK_CLIENT_ID && 
    process.env.TIKTOK_CLIENT_SECRET && 
    process.env.TIKTOK_CALLBACK_URL;
  
  console.log(`TikTok OAuth configuration: ${tikTokConfigured ? '✅ Complete' : '⚠️ Incomplete'}`);

  // Check for any running Node.js processes
  try {
    console.log('\n🔍 Checking running processes...');
    const cmd = process.platform === 'win32' 
      ? 'tasklist | findstr node' 
      : 'ps aux | grep node | grep -v grep';
    const output = execSync(cmd, { encoding: 'utf8' });
    console.log('Node processes found:');
    console.log(output);
  } catch (err) {
    console.log('No Node.js processes detected or error running command');
  }
  
  // Summary
  console.log('\n📋 Diagnostic Summary:');
  console.log('- The application is configured to run on port 5000');
  console.log('- If port 5000 is unavailable, it will try port 5001, 5002, etc.');
  console.log('- TikTok authentication is conditionally enabled based on available credentials');
  console.log('- Check logs above for missing files or configuration issues');
}

// Run the diagnostics
runDiagnostics().catch(err => {
  console.error('❌ Diagnostic error:', err);
});