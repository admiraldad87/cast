/**
 * This proxy script solves port conflicts in the Replit environment
 * by redirecting traffic from port 15000 to port 5001
 * where our actual application will run.
 */

const http = require('http');
const net = require('net');
const { createProxyServer } = require('http-proxy');

const PROXY_PORT = 15000;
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

// Start the proxy server
server.listen(PROXY_PORT, () => {
  console.log(`🚀 Proxy server running on port ${PROXY_PORT} -> forwarding to port ${TARGET_PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down proxy server...');
  server.close(() => {
    console.log('Proxy server closed');
    process.exit(0);
  });
});