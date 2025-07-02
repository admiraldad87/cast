#!/usr/bin/env node
/**
 * Production Server Runner
 * Starts the production server with proper configuration
 */

import { spawn } from 'child_process';
import { existsSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function log(message) {
  console.log(`[Production] ${message}`);
}

async function startProduction() {
  const distPath = path.join(__dirname, 'dist');
  
  if (!existsSync(distPath)) {
    log('❌ dist directory not found. Run deployment preparation first.');
    process.exit(1);
  }

  if (!existsSync(path.join(distPath, 'index.js'))) {
    log('❌ dist/index.js not found. Run deployment preparation first.');
    process.exit(1);
  }

  log('🚀 Starting production server...');
  log('📍 Port: 5001');
  log('🌍 Environment: production');

  const env = {
    ...process.env,
    NODE_ENV: 'production',
    PORT: '5001'
  };

  const child = spawn('node', ['index.js'], {
    cwd: distPath,
    env: env,
    stdio: 'inherit'
  });

  child.on('error', (error) => {
    log(`❌ Failed to start server: ${error.message}`);
    process.exit(1);
  });

  child.on('exit', (code) => {
    log(`🛑 Server exited with code ${code}`);
    process.exit(code);
  });

  // Handle graceful shutdown
  process.on('SIGINT', () => {
    log('🛑 Shutting down production server...');
    child.kill('SIGINT');
  });

  process.on('SIGTERM', () => {
    log('🛑 Terminating production server...');
    child.kill('SIGTERM');
  });
}

startProduction().catch((error) => {
  log(`💥 Unhandled error: ${error.message}`);
  process.exit(1);
});