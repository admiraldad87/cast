// Simple HTTP proxy server for Replit environment
// This routes traffic from port 5000 (expected by Replit) to port 5001 (used by our app)
const http = require('http');
const { spawn } = require('child_process');

// Configuration
const PUBLIC_PORT = 5000; // The port that Replit expects
const APPLICATION_PORT = 5001; // The port our actual server will run on

console.log(`🚀 Starting OurCasts in Replit environment`);
console.log(`🔄 Setting up proxy from port ${PUBLIC_PORT} to ${APPLICATION_PORT}`);

// Start the application process
const appProcess = spawn('npm', ['run', 'dev'], {
  env: { ...process.env, PORT: APPLICATION_PORT.toString() },
  stdio: 'inherit' // Show output in the console
});

// Create a simple HTTP proxy
const proxyServer = http.createServer((clientReq, clientRes) => {
  console.log(`Proxying: ${clientReq.method} ${clientReq.url}`);
  
  const options = {
    hostname: 'localhost',
    port: APPLICATION_PORT,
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
proxyServer.listen(PUBLIC_PORT, '0.0.0.0', () => {
  console.log(`✅ Proxy server listening on port ${PUBLIC_PORT}`);
  console.log(`💻 App will be available at http://localhost:${PUBLIC_PORT}`);
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down...');
  
  // Close the proxy server
  proxyServer.close(() => {
    console.log('Proxy server closed');
  });
  
  // Kill the application process
  if (appProcess && !appProcess.killed) {
    appProcess.kill();
    console.log('Application process terminated');
  }
  
  process.exit(0);
});

// Handle errors
proxyServer.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PUBLIC_PORT} is already in use. Cannot start proxy.`);
  } else {
    console.error('Proxy server error:', err);
  }
  
  // Try to kill the app process if it's running
  if (appProcess && !appProcess.killed) {
    appProcess.kill();
  }
  
  process.exit(1);
});