// Custom startup script for OurCasts in the Replit environment
import { spawn } from 'child_process';
import { createServer } from 'http';
import { createProxy } from 'proxy';

// Configuration
const PUBLIC_PORT = 5000; // The port that Replit expects
const APPLICATION_PORT = 5001; // The port our actual server will run on

console.log(`🚀 Starting OurCasts in Replit environment`);
console.log(`🔄 Setting up proxy from port ${PUBLIC_PORT} to ${APPLICATION_PORT}`);

// Set environment variables for the application server
process.env.PORT = APPLICATION_PORT.toString();

// Start the actual application server with npm run dev
console.log('📦 Starting application server...');
const appProcess = spawn('npm', ['run', 'dev'], {
  env: process.env,
  stdio: 'inherit' // Show output in the console
});

// Create a proxy server to forward requests from port 5000 to 5001
const proxyServer = createServer((req, res) => {
  // Modify the request to point to our actual server
  req.url = `http://localhost:${APPLICATION_PORT}${req.url}`;
  createProxy(req, res);
});

// Start the proxy server
proxyServer.listen(PUBLIC_PORT, '0.0.0.0', () => {
  console.log(`✅ Proxy server listening on port ${PUBLIC_PORT}`);
  console.log(`💻 App will be available at http://localhost:${PUBLIC_PORT}`);
});

// Handle cleanup on process exit
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down...');
  if (proxyServer) {
    proxyServer.close();
  }
  if (appProcess) {
    appProcess.kill();
  }
  process.exit(0);
});