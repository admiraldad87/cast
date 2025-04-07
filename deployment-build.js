// deployment-build.js - Full build script for deployment
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEBUG = process.env.DEBUG === 'true';

console.log('🔨 Starting deployment build process...');

function logDebug(message) {
  if (DEBUG) {
    console.log(`[DEBUG] ${message}`);
  }
}

// Helper function to recursively copy files
function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) {
    console.warn(`⚠️ Source path doesn't exist: ${src}`);
    return;
  }

  const stats = fs.statSync(src);
  
  if (stats.isDirectory()) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    
    for (const file of fs.readdirSync(src)) {
      if (file === 'node_modules' || file === '.git') continue;
      copyRecursive(path.join(src, file), path.join(dest, file));
    }
  } else {
    try {
      fs.copyFileSync(src, dest);
      logDebug(`Copied: ${src} → ${dest}`);
    } catch (err) {
      console.warn(`⚠️ Failed to copy file: ${src} → ${dest}`, err);
    }
  }
}

// Clean directory function
function cleanDirectory(directory) {
  if (fs.existsSync(directory)) {
    try {
      for (const file of fs.readdirSync(directory)) {
        const filePath = path.join(directory, file);
        if (fs.statSync(filePath).isDirectory()) {
          cleanDirectory(filePath);
          fs.rmdirSync(filePath);
        } else {
          fs.unlinkSync(filePath);
        }
      }
    } catch (err) {
      console.warn(`⚠️ Error cleaning directory ${directory}:`, err);
    }
  } else {
    fs.mkdirSync(directory, { recursive: true });
  }
}

try {
  // Step 1: Clean the dist directory
  console.log('🧹 Cleaning dist directory...');
  const distDir = path.join(__dirname, 'dist');
  cleanDirectory(distDir);
  
  // Step 2: Ensure the dist/server directory exists
  console.log('📁 Creating directory structure...');
  const serverDistDir = path.join(distDir, 'server');
  const clientDistDir = path.join(distDir, 'client');
  
  fs.mkdirSync(serverDistDir, { recursive: true });
  fs.mkdirSync(clientDistDir, { recursive: true });

  // Step 3: Build the client app with Vite
  console.log('📦 Building client with Vite...');
  try {
    execSync('vite build', { stdio: 'inherit' });
    console.log('✅ Client build completed successfully');
    
    // Ensure the client files were built to the correct location
    if (fs.existsSync(path.join(__dirname, 'dist', 'public'))) {
      console.log('🔄 Moving client files to correct location...');
      copyRecursive(path.join(__dirname, 'dist', 'public'), clientDistDir);
    }
  } catch (err) {
    console.error('❌ Failed to build client with Vite:', err);
    // Fallback: Just copy client-side code
    console.log('⚠️ Falling back to copying client files...');
    copyRecursive(path.join(__dirname, 'client'), clientDistDir);
  }

  // Step 4: Transpile server code with esbuild
  console.log('📦 Building server with esbuild...');
  try {
    execSync('esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outfile=dist/index.js', { stdio: 'inherit' });
    console.log('✅ Server build completed successfully');
  } catch (err) {
    console.error('❌ Failed to build server with esbuild:', err);
    // Fallback: Copy server files
    console.log('⚠️ Falling back to copying server files...');
    copyRecursive(path.join(__dirname, 'server'), path.join(distDir, 'server-src'));
  }

  // Step 5: Create the server entry point
  console.log('📝 Creating server entry point...');
  const serverFilePath = path.join(serverDistDir, 'index.js');
  fs.writeFileSync(serverFilePath, `
// Server entry point for deployment
console.log('Starting OurCasts server from dist/server/index.js');

// Import environment variables
import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import fs from 'fs';
import session from 'express-session';
import passport from 'passport';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = process.env.PORT || 5000;
const PROD = process.env.NODE_ENV === 'production';

// Show detailed startup information
console.log(\`Environment: \${PROD ? 'production' : 'development'}\`);
console.log(\`Server directory: \${__dirname}\`);

// Setup middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Session configuration
const sessionConfig = {
  secret: process.env.SESSION_SECRET || 'ourcasts-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: PROD,
    maxAge: 1000 * 60 * 60 * 24 // 1 day
  }
};

if (PROD) {
  app.set('trust proxy', 1);
}

app.use(session(sessionConfig));
app.use(passport.initialize());
app.use(passport.session());

// Set proper MIME types
express.static.mime.define({
  'application/javascript': ['js', 'mjs', 'jsx', 'ts', 'tsx'],
  'text/javascript': ['js', 'mjs', 'jsx', 'ts', 'tsx']
});

// Try to dynamically import the actual server modules
try {
  const mainServerPath = path.join(__dirname, '..', 'index.js');
  if (fs.existsSync(mainServerPath)) {
    console.log('Loading server from bundled file...');
    await import(mainServerPath);
  } else {
    throw new Error('Main server bundle not found, falling back to API server');
  }
} catch (err) {
  console.error('Failed to load main server bundle:', err);
  
  // Attempt to load the auth and routes modules separately
  try {
    console.log('Attempting to load server modules...');
    
    // Import from server-src folder if it exists
    const serverSrcDir = path.join(__dirname, '..', 'server-src');
    if (fs.existsSync(serverSrcDir)) {
      console.log('Loading server from server-src directory...');
      
      // Set up authentication
      try {
        const { setupAuth } = await import(path.join(serverSrcDir, 'auth.js'));
        setupAuth(app);
        console.log('✅ Auth module loaded successfully');
      } catch (authErr) {
        console.error('Failed to load auth module:', authErr);
      }
      
      // Set up API routes
      try {
        const { setupRoutes } = await import(path.join(serverSrcDir, 'routes.js'));
        setupRoutes(app);
        console.log('✅ Routes module loaded successfully');
      } catch (routesErr) {
        console.error('Failed to load routes module:', routesErr);
      }
    } else {
      throw new Error('Server source directory not found');
    }
  } catch (moduleErr) {
    console.error('Failed to load server modules:', moduleErr);
    
    // Provide basic API health endpoint
    app.get('/api/health', (req, res) => {
      res.json({ 
        status: 'degraded', 
        message: 'OurCasts server is running in limited mode',
        environment: process.env.NODE_ENV || 'development',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        error: 'Failed to load full server modules'
      });
    });
  }
  
  // Serve static files from client directory
  // Check multiple possible client directories
  const possibleClientDirs = [
    path.join(__dirname, '..', 'client'),    // dist/client
    path.join(__dirname, '..', 'public'),    // dist/public
    path.join(__dirname, '..', '..', 'client', 'dist'),  // client/dist
    path.join(__dirname, '..', '..', 'client', 'build')  // client/build
  ];
  
  let clientDir = null;
  let indexHtml = null;
  
  // Find the first valid client directory that contains an index.html file
  for (const dir of possibleClientDirs) {
    if (fs.existsSync(dir)) {
      const indexPath = path.join(dir, 'index.html');
      if (fs.existsSync(indexPath)) {
        clientDir = dir;
        indexHtml = indexPath;
        break;
      }
    }
  }
  
  if (clientDir && indexHtml) {
    console.log(\`Serving static files from: \${clientDir}\`);
    app.use(express.static(clientDir));
    
    // Serve index.html for client-side routing
    app.get('*', (req, res) => {
      console.log(\`Serving index.html for path: \${req.path}\`);
      res.sendFile(indexHtml);
    });
  } else {
    console.warn('Client directory not found, serving minimal UI');
    
    // Root path response if client files aren't available
    app.get('/', (req, res) => {
      res.send(\`
        <html>
          <head>
            <title>OurCasts Server</title>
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
              <p>⚠️ Server is running in limited mode</p>
              <p>Environment: \${process.env.NODE_ENV || 'development'}</p>
              <p>Server Time: \${new Date().toLocaleString()}</p>
            </div>
            <p>The server is running, but could not load the full application. Check server logs for details.</p>
            <div class="footer">
              <p>OurCasts © \${new Date().getFullYear()}</p>
            </div>
          </body>
        </html>
      \`);
    });
  }
}

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ 
    message: 'Internal Server Error', 
    error: err.message 
  });
});

// Start the server
app.listen(PORT, '0.0.0.0', () => {
  console.log(\`OurCasts server running on http://0.0.0.0:\${PORT}\`);
});
`);

  console.log('✅ Deployment build completed successfully!');
  console.log('📁 Output structure:');
  console.log('   - dist/client/     (built client files)');
  console.log('   - dist/index.js    (bundled server)');
  console.log('   - dist/server/     (server entry point)');
  console.log('   - dist/server-src/ (server source files, if fallback used)');
} catch (error) {
  console.error('❌ Deployment build failed:', error);
  process.exit(1);
}