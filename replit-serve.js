// Special script for serving the application in the Replit environment
// This is designed to work with Replit's specific port requirements

// Simple HTTP server that forwards to our actual server
const http = require('http');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

// Configuration
const REPLIT_PORT = 5000; // The port that Replit expects
const ACTUAL_PORT = 5001; // The port our actual server will run on

console.log(`🚀 Setting up OurCasts proxy server`);
console.log(`🔄 Forwarding requests from port ${REPLIT_PORT} to ${ACTUAL_PORT}`);

// Start the actual application server
const appProcess = spawn('node', ['server/index.js'], {
  env: {
    ...process.env,
    PORT: ACTUAL_PORT.toString(),
    NODE_ENV: process.env.NODE_ENV || 'development'
  },
  stdio: 'pipe' // Capture stdout/stderr
});

// Log application output
appProcess.stdout.on('data', (data) => {
  process.stdout.write(`[App] ${data}`);
});

appProcess.stderr.on('data', (data) => {
  process.stderr.write(`[App] ${data}`);
});

// Handle app process events
appProcess.on('error', (err) => {
  console.error('❌ Failed to start application process:', err);
});

appProcess.on('close', (code) => {
  console.log(`Application process exited with code ${code}`);
  process.exit(code);
});

// Create a proxy server
const server = http.createServer((req, res) => {
  // Forward the request to the actual server
  const options = {
    hostname: 'localhost',
    port: ACTUAL_PORT,
    path: req.url,
    method: req.method,
    headers: req.headers
  };

  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode, proxyRes.headers);
    proxyRes.pipe(res);
  });

  req.pipe(proxyReq);

  proxyReq.on('error', (e) => {
    console.error(`Proxy error: ${e.message}`);
    res.statusCode = 502;
    res.end('Proxy Error: Application server might be starting up or unavailable');
  });
});

// Start the proxy server
server.listen(REPLIT_PORT, '0.0.0.0', () => {
  console.log(`✅ Proxy server listening on port ${REPLIT_PORT}`);
});

// Handle proxy server errors
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${REPLIT_PORT} is already in use`);
  } else {
    console.error('❌ Proxy server error:', err);
  }
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down...');
  server.close();
  if (appProcess) {
    appProcess.kill();
  }
});

console.log('\n📋 Troubleshooting:');
console.log('- If the server fails to start, check logs for errors');
console.log('- If proxy cannot connect, ensure application server is running on port 5001');
console.log(`- For direct access (bypassing proxy): http://localhost:${ACTUAL_PORT}`);

console.log('\n🔗 Access Information:');
console.log(`- Access the app at: http://localhost:${REPLIT_PORT}`);
console.log(`- API endpoints will be available at: http://localhost:${REPLIT_PORT}/api/*`);