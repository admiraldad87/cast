// Specialized diagnostic script for port conflict investigation
const { execSync } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

console.log('🔍 OurCasts Port Conflict Diagnostic Tool');
console.log('======================================');

// Function to check if a port responds to HTTP requests
function checkPortHTTP(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${port}`, () => {
      resolve(true);
    }).on('error', () => {
      resolve(false);
    });
    
    // Set a timeout in case the request hangs
    req.setTimeout(3000, () => {
      req.abort();
      resolve(false);
    });
  });
}

// Function to attempt to bind to a port
function attemptToBind(port) {
  return new Promise((resolve) => {
    const server = http.createServer();
    server.listen(port, '0.0.0.0', () => {
      // Successfully bound to port
      server.close(() => {
        resolve(true);
      });
    }).on('error', () => {
      // Failed to bind to port
      resolve(false);
    });
  });
}

// Check Replit configuration files
function checkReplitConfig() {
  console.log('\n📋 Checking Replit Configuration:');
  
  try {
    const configPath = path.join(process.cwd(), '.replit');
    if (fs.existsSync(configPath)) {
      const config = fs.readFileSync(configPath, 'utf8');
      console.log('  .replit file exists');
      
      // Extract port configurations
      const portMatches = config.match(/localPort = (\d+)/g);
      if (portMatches) {
        console.log('  Port configurations found:');
        portMatches.forEach(match => {
          console.log(`  - ${match}`);
        });
      } else {
        console.log('  No port configurations found in .replit');
      }
      
      // Look for workflow configurations
      if (config.includes('workflow')) {
        console.log('  Workflow configuration exists');
        
        const waitForPortMatch = config.match(/waitForPort = (\d+)/);
        if (waitForPortMatch) {
          console.log(`  Workflow is configured to wait for port: ${waitForPortMatch[1]}`);
        }
      }
    } else {
      console.log('  .replit file not found');
    }
  } catch (error) {
    console.error('  Error reading .replit file:', error.message);
  }
}

// Check environment variables
function checkEnvironmentVars() {
  console.log('\n🌐 Environment Variables:');
  const relevantVars = [
    'PORT', 'NODE_ENV', 'REPL_ID', 'REPL_OWNER', 'REPL_SLUG', 'REPL_LANGUAGE'
  ];
  
  relevantVars.forEach(varName => {
    console.log(`  ${varName}: ${process.env[varName] || 'Not set'}`);
  });
}

// Check server configuration
function checkServerConfig() {
  console.log('\n⚙️ Server Configuration:');
  
  try {
    // Check server/index.ts
    const serverPath = path.join(process.cwd(), 'server', 'index.ts');
    if (fs.existsSync(serverPath)) {
      const serverContent = fs.readFileSync(serverPath, 'utf8');
      console.log('  server/index.ts exists');
      
      // Look for port configuration
      const portMatch = serverContent.match(/const initialPort = parseInt\(process\.env\.PORT \|\| "(\d+)"/);
      if (portMatch) {
        console.log(`  Default port in server code: ${portMatch[1]}`);
      } else {
        console.log('  Could not determine default port from server code');
      }
    } else {
      console.log('  server/index.ts not found');
    }
  } catch (error) {
    console.error('  Error reading server file:', error.message);
  }
}

// Check package.json scripts
function checkPackageScripts() {
  console.log('\n📦 Package Scripts:');
  
  try {
    const packagePath = path.join(process.cwd(), 'package.json');
    if (fs.existsSync(packagePath)) {
      const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
      console.log('  package.json exists');
      
      if (packageJson.scripts) {
        console.log('  Scripts:');
        Object.entries(packageJson.scripts).forEach(([name, script]) => {
          console.log(`  - ${name}: ${script}`);
        });
      } else {
        console.log('  No scripts defined in package.json');
      }
    } else {
      console.log('  package.json not found');
    }
  } catch (error) {
    console.error('  Error reading package.json:', error.message);
  }
}

// Check current processes
function checkProcesses() {
  console.log('\n🔄 Running Processes:');
  
  try {
    // Check for Node processes
    const output = execSync('ps aux | grep node', { encoding: 'utf8' });
    const lines = output.split('\n').filter(line => line && !line.includes('grep node'));
    
    if (lines.length > 0) {
      console.log('  Node processes found:');
      lines.forEach(line => {
        const simplified = line.replace(/\s+/g, ' ').trim();
        console.log(`  - ${simplified}`);
      });
    } else {
      console.log('  No Node processes found');
    }
  } catch (error) {
    console.log('  Error checking processes:', error.message);
  }
}

// Main diagnostic function
async function runDiagnostics() {
  // Check environment
  checkEnvironmentVars();
  
  // Check config files
  checkReplitConfig();
  checkServerConfig();
  checkPackageScripts();
  
  // Check processes
  checkProcesses();
  
  // Check ports
  console.log('\n🔌 Port Availability:');
  
  // Test ports 5000-5005
  const portsToCheck = [5000, 5001, 5002, 5003, 5004, 5005];
  
  for (const port of portsToCheck) {
    const responds = await checkPortHTTP(port);
    const canBind = await attemptToBind(port);
    
    console.log(`  Port ${port}:`);
    console.log(`    - Responds to HTTP: ${responds ? 'Yes' : 'No'}`);
    console.log(`    - Can bind to port: ${canBind ? 'Yes' : 'No'}`);
  }
  
  // Summary and recommendations
  console.log('\n📋 Summary and Recommendations:');
  console.log('  1. The Replit workflow expects the application on port 5000');
  console.log('  2. Our server is configured to use port 5001 as fallback');
  console.log('  3. Consider these options:');
  console.log('     - Modify server code to always try port 5000 first');
  console.log('     - Implement a port proxy from 5000 to where the app is running');
  console.log('     - Update the Replit workflow to wait for port 5001 instead');
}

// Run the diagnostics
runDiagnostics().catch(err => {
  console.error('❌ Diagnostic error:', err);
});