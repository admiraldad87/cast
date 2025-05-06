/**
 * This proxy script solves port conflicts in the Replit environment
 * by redirecting traffic from port 5000 (already in use) to port 5001
 * where our actual application will run.
 */

const http = require('http');
const net = require('net');
const { createProxyServer } = require('http-proxy');

const PROXY_PORT = 5000;
const TARGET_PORT = 5001;

// Create a proxy server instance
const proxy = createProxyServer({
  target: {
    host: 'localhost',
    port: TARGET_PORT
  },
  ws: true
});

// Create HTTP server for proxy
const server = http.createServer((req, res) => {
  console.log(`Proxying HTTP request: ${req.method} ${req.url}`);
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    res.writeHead(200, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    return res.end();
  }

  // Forward all HTTP requests to target
  proxy.web(req, res, {}, (err) => {
    console.error('Proxy error:', err);
    res.writeHead(502, { 'Content-Type': 'text/plain' });
    res.end('Proxy error: The application server is not responding');
  });
});

// Handle WebSocket upgrade requests
server.on('upgrade', (req, socket, head) => {
  console.log(`Proxying WebSocket upgrade: ${req.url}`);
  proxy.ws(req, socket, head, (err) => {
    console.error('WebSocket proxy error:', err);
    socket.end();
  });
});

// Handle proxy server errors
proxy.on('error', (err, req, res) => {
  console.error(`Proxy error for ${req.url}:`, err);
  if (res.writeHead) {
    res.writeHead(502, { 'Content-Type': 'text/plain' });
    res.end('Proxy error: Unable to connect to the application server');
  }
});

// Attempt to start the proxy server with automatic retry
const maxRetries = 5;
let retries = 0;
let running = false;

function startProxyServer() {
  if (running) return;
  
  const startupDelay = retries * 1000; // Exponential backoff
  
  setTimeout(() => {
    server.listen(PROXY_PORT, () => {
      console.log(`🚀 Proxy server running on port ${PROXY_PORT} -> forwarding to port ${TARGET_PORT}`);
      running = true;
    });
    
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`Port ${PROXY_PORT} is still in use, retrying...`);
        server.close();
        
        if (retries < maxRetries) {
          retries++;
          console.log(`Retrying in ${retries} seconds... (attempt ${retries}/${maxRetries})`);
          startProxyServer();
        } else {
          console.error(`Failed to start proxy after ${maxRetries} attempts`);
          process.exit(1);
        }
      } else {
        console.error('Proxy server error:', err);
      }
    });
  }, startupDelay);
}

// Check if the target port is available
function checkTargetPort() {
  const socket = new net.Socket();
  
  socket.setTimeout(1000);
  socket.on('error', () => {
    console.log(`Target port ${TARGET_PORT} is not active yet. Waiting...`);
    setTimeout(checkTargetPort, 1000);
  });
  
  socket.on('timeout', () => {
    socket.destroy();
    console.log(`Connection to port ${TARGET_PORT} timed out. Waiting...`);
    setTimeout(checkTargetPort, 1000);
  });
  
  socket.connect(TARGET_PORT, 'localhost', () => {
    console.log(`✅ Target port ${TARGET_PORT} is active! Starting proxy...`);
    socket.destroy();
    startProxyServer();
  });
}

// Start the monitoring and proxy process
console.log(`🔄 Monitoring for application on port ${TARGET_PORT}...`);
checkTargetPort();

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down proxy server...');
  server.close(() => {
    console.log('Proxy server closed');
    process.exit(0);
  });
});