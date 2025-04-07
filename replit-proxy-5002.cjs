// Simple HTTP proxy server for Replit environment
// This forwards traffic from port 5002 (available) to port 5000 (expected by Replit)
const http = require('http');
const { spawn } = require('child_process');

// Configuration
const PROXY_PORT = 5002; // An available port
const REPLIT_PORT = 5000; // The port that Replit expects

console.log(`🚀 Starting OurCasts proxy in Replit environment`);
console.log(`🔄 Setting up proxy from port ${PROXY_PORT} to ${REPLIT_PORT}`);

// Create a simple HTTP proxy
const proxyServer = http.createServer((clientReq, clientRes) => {
  console.log(`Proxying: ${clientReq.method} ${clientReq.url}`);
  
  const options = {
    hostname: 'localhost',
    port: REPLIT_PORT,
    path: clientReq.url,
    method: clientReq.method,
    headers: clientReq.headers
  };
  
  const proxyReq = http.request(options, (proxyRes) => {
    clientRes.writeHead(proxyRes.statusCode, proxyRes.headers);
    proxyRes.pipe(clientRes, { end: true });
  });
  
  clientReq.pipe(proxyReq, { end: true });
  
  proxyReq.on('error', (err) => {
    console.error('Proxy request error:', err);
    if (!clientRes.headersSent) {
      clientRes.writeHead(502);
      clientRes.end('Proxy Error: Unable to connect to application server');
    }
  });
});

// Start the proxy server
proxyServer.listen(PROXY_PORT, '0.0.0.0', () => {
  console.log(`✅ Proxy server listening on port ${PROXY_PORT}`);
  console.log(`💻 App will be available at http://localhost:${PROXY_PORT}`);
  console.log(`⚠️ This is just a reverse proxy to port ${REPLIT_PORT}`);
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down...');
  
  // Close the proxy server
  proxyServer.close(() => {
    console.log('Proxy server closed');
  });
  
  process.exit(0);
});

// Handle errors
proxyServer.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PROXY_PORT} is already in use. Cannot start proxy.`);
  } else {
    console.error('Proxy server error:', err);
  }
  
  process.exit(1);
});