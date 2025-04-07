// deployment-build.js - Lightweight build script specifically for deployment
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('🔨 Starting deployment build process...');

try {
  // Step 1: Ensure the dist/server directory exists
  console.log('📁 Creating directory structure...');
  const serverDistDir = path.join(__dirname, 'dist', 'server');
  if (!fs.existsSync(serverDistDir)) {
    fs.mkdirSync(serverDistDir, { recursive: true });
  }

  // Step 2: Create the server file with minimal dependency
  console.log('📝 Creating deployment server file...');
  const serverFilePath = path.join(serverDistDir, 'index.js');
  fs.writeFileSync(serverFilePath, `
// Server entry point for deployment
console.log('Starting OurCasts server from dist/server/index.js');

// Import CommonJS modules
import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables
dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;
const PROD = process.env.NODE_ENV === 'production';

// Setup API routes
app.use(express.json());

// Fallback routes
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'OurCasts server is running',
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Root path response
app.get('/', (req, res) => {
  res.send(\`
    <html>
      <head>
        <title>OurCasts API Server</title>
        <style>
          body { font-family: system-ui, sans-serif; max-width: 800px; margin: 0 auto; padding: 2rem; }
          h1 { color: #0077cc; }
          .status { background: #e6f7ff; padding: 1rem; border-radius: 0.5rem; }
          .footer { margin-top: 2rem; font-size: 0.8rem; color: #666; }
        </style>
      </head>
      <body>
        <h1>OurCasts Server</h1>
        <div class="status">
          <p>✅ Server is running properly!</p>
          <p>Environment: \${process.env.NODE_ENV || 'development'}</p>
          <p>Server Time: \${new Date().toLocaleString()}</p>
        </div>
        <p>This is the API server for OurCasts. For the frontend application, please use a web browser.</p>
        <div class="footer">
          <p>OurCasts © \${new Date().getFullYear()}</p>
        </div>
      </body>
    </html>
  \`);
});

// Start the server
app.listen(PORT, '0.0.0.0', () => {
  console.log(\`Server running on http://0.0.0.0:\${PORT}\`);
});
`);

  console.log('✅ Deployment build completed successfully!');
  console.log('📁 Output: dist/server/index.js');
} catch (error) {
  console.error('❌ Deployment build failed:', error);
  process.exit(1);
}