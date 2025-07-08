// Production server entry point
import express from "express";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import cors from "cors";
import { registerRoutes } from "./routes";
import { serveStatic, log } from "./vite";
import passport from "passport";
import session from "express-session";
import createMemoryStore from "memorystore";
import { setupAuth } from "./auth";
import { setupJwtAuth } from "./jwt-auth";
import cookieParser from 'cookie-parser';
import { initializeCreekCache } from './utils/creek-cache';
import { startCreekCacheJob } from './cron/creek-cache-job';
import { startPriceScraperJob, stopPriceScraperJob } from './cron/price-scraper-job';
import { startLurePriceUpdater } from './cron/lure-price-updater';
import { initScheduler, stopScheduler } from './utils/scheduler';
import { initializeWebSocketServer } from './utils/websocket-manager';
import { initializeDefaultBadges } from './services/initial-badges';
import { startWeatherAlertJob, stopWeatherAlertJob } from './cron/weather-alert-job';
import { calculateCreatorScores } from './scoring';
import { CronJob } from 'cron';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function startProductionServer() {
  const app = express();
  const server = createServer(app);
  
  // Set trust proxy to allow proper cookie handling behind proxies
  app.set('trust proxy', 1);
  
  // Enable CORS with credentials for authentication
  app.use(cors({
    origin: true, // Allow all origins in production
    credentials: true, // Critical for cookies/authentication
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'X-API-Request']
  }));
  
  // Setup JSON middleware
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));
  app.use(cookieParser());

  // Setup JWT authentication for consistency between environments
  setupJwtAuth(app);

  // Set up session handling with secure cookies for production
  const MemoryStore = createMemoryStore(session);
  const sessionSettings: session.SessionOptions = {
    secret: process.env.REPL_ID || "fishing-app-production",
    resave: true,
    saveUninitialized: false,
    cookie: {
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      secure: true, // Always use secure cookies in production
      sameSite: 'lax'
    },
    store: new MemoryStore({
      checkPeriod: 86400000, // 24 hours
    }),
  };

  // Enable trust proxy to ensure secure cookies work properly
  app.set("trust proxy", 1);
  
  // Initialize session and authentication
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());
  
  // Set up authentication strategies and routes
  setupAuth(app);
  
  // API request logging and identification
  app.use('/api', (req, res, next) => {
    res.locals.isApiRoute = true;
    req.headers['x-api-request'] = 'true';
    
    res.set({
      'Content-Type': 'application/json',
      'X-API-Route': 'true',
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
      'Surrogate-Control': 'no-store'
    });
    
    console.log(`API request received: ${req.method} ${req.originalUrl}`);
    next();
  });

  // Set proper MIME types
  express.static.mime.define({
    'application/javascript': ['js', 'mjs', 'jsx', 'ts', 'tsx'],
    'text/javascript': ['js', 'mjs', 'jsx', 'ts', 'tsx']
  });

  // Add logging middleware
  app.use((req, res, next) => {
    const start = Date.now();
    const path = req.path;
    let capturedJsonResponse: Record<string, any> | undefined = undefined;

    const originalResJson = res.json;
    res.json = function (bodyJson, ...args) {
      capturedJsonResponse = bodyJson;
      return originalResJson.apply(res, [bodyJson, ...args]);
    };

    res.on("finish", () => {
      const duration = Date.now() - start;
      if (path.startsWith("/api")) {
        let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
        if (capturedJsonResponse) {
          logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
        }

        if (logLine.length > 80) {
          logLine = logLine.slice(0, 79) + "…";
        }

        log(logLine);
      }
    });

    next();
  });

  // Register API routes
  registerRoutes(app);

  // Initialize creek cache and start ALL background services for production
  try {
    console.log('🚀 Initializing creek cache in production mode...');
    await initializeCreekCache();
    
    // Start the background job to refresh the cache periodically
    startCreekCacheJob();
    console.log('✅ Creek cache and refresh job started successfully');
    
    // **CRITICAL FIX: Initialize ALL missing background services in production**
    console.log('⚡ Starting weather alert monitoring with ultra-fast 30-second polling...');
    startWeatherAlertJob();
    
    console.log('🏆 Initializing default badges for creek reports...');
    await initializeDefaultBadges();
    
    console.log('📊 Initializing background job scheduler...');
    initScheduler();
    
    console.log('💰 Starting price scraper job for twice-daily price checks...');
    startPriceScraperJob();
    
    console.log('🎣 Starting automated lure price updater (every 6 hours)...');
    startLurePriceUpdater();
    
    console.log('🔗 Initializing WebSocket server for real-time updates...');
    initializeWebSocketServer(server);
    
    // Set up creator scoring job (every 15 days at midnight)
    console.log('📈 Setting up creator scoring job...');
    new CronJob('0 0 */15 * *', calculateCreatorScores, null, true);
    
    console.log('🎉 ALL PRODUCTION BACKGROUND SERVICES STARTED SUCCESSFULLY!');
    
    // Set up cleanup for graceful shutdown
    process.on('SIGTERM', () => {
      console.log('SIGTERM received, shutting down schedulers...');
      stopScheduler();
      stopWeatherAlertJob();
      stopPriceScraperJob();
      process.exit(0);
    });

    process.on('SIGINT', () => {
      console.log('SIGINT received, shutting down schedulers...');
      stopScheduler();
      stopWeatherAlertJob();
      stopPriceScraperJob();
      process.exit(0);
    });
    
  } catch (error) {
    console.error('❌ Error initializing production background services:', error);
    // Non-fatal error, continue server startup
  }

  // Add critical authentication endpoints directly to ensure they work properly
  app.get('/api/user', (req, res) => {
    if (req.isAuthenticated() && req.user) {
      console.log('User authenticated:', req.user.username || req.user.id);
      return res.json(req.user);
    }
    // Return guest user object when not authenticated
    console.log('User not authenticated, returning guest user');
    return res.json({
      id: -1,
      username: 'guest',
      isAdmin: false,
      role: 'guest',
      emailVerified: false
    });
  });
  
  // Add login endpoint directly in production server
  app.post('/api/login', (req, res, next) => {
    console.log('PRODUCTION Login request received:', {
      username: req.body.username,
      hasPassword: !!req.body.password
    });

    passport.authenticate('local', (err: any, user: any, info: any) => {
      if (err) {
        console.error('Authentication error:', err);
        return res.status(500).json({ error: 'Authentication error', message: err.message });
      }

      if (!user) {
        console.log('Authentication failed:', info?.message);
        return res.status(401).json({ error: 'Authentication failed', message: info?.message ?? 'Invalid credentials' });
      }

      req.logIn(user, (err: any) => {
        if (err) {
          console.error('Login error:', err);
          return res.status(500).json({ error: 'Login error', message: err.message });
        }

        console.log('Login successful for user:', user.username);
        return res.json({
          ok: true,
          user: {
            id: user.id,
            username: user.username,
            email: user.email,
            isAdmin: user.isAdmin,
            avatarUrl: user.avatarUrl
          }
        });
      });
    })(req, res, next);
  });
  
  // Add logout endpoint directly in production server
  app.post('/api/logout', (req, res) => {
    req.logout((err: any) => {
      if (err) {
        return res.status(500).json({ error: 'Logout failed', message: err.message });
      }
      res.json({ ok: true });
    });
  });

  // Add health check endpoint with authentication status
  app.get('/api/health/auth', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      authenticated: req.isAuthenticated(),
      user: req.isAuthenticated() && req.user ? req.user.username || req.user.id : null,
      session: req.session ? true : false,
      sessionId: req.sessionID || null,
      cookie: req.session?.cookie ? {
        maxAge: req.session.cookie.maxAge,
        expires: req.session.cookie.expires,
        secure: req.session.cookie.secure,
        httpOnly: req.session.cookie.httpOnly,
      } : null
    });
  });

  // Add health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      version: '1.0.0',
      server: 'OurCasts API',
      uptime: process.uptime()
    });
  });

  // Add diagnostics endpoint
  app.get('/api/diagnostics', (req, res) => {
    const distDir = path.resolve(__dirname, "..", "public");
    const originalClientDir = path.resolve(__dirname, "..", "..", "client");
    const currentDir = process.cwd();
    
    const paths: Record<string, string> = {
      distDir,
      originalClientDir,
      currentDir,
      __dirname
    };
    
    const exists: Record<string, boolean> = {};
    Object.keys(paths).forEach(key => {
      exists[key] = fs.existsSync(paths[key]);
    });
    
    res.json({
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      port: process.env.PORT,
      paths,
      exists,
      nodeVersion: process.version,
      env: {
        PORT: process.env.PORT,
        NODE_ENV: process.env.NODE_ENV,
      }
    });
  });

  // Serve static files
  try {
    // Try to use the standard serveStatic function first
    try {
      serveStatic(app);
      log("Static files are being served through standard serveStatic function");
    } catch (staticError) {
      log("Standard static file serving failed, using fallback approach");
      console.error("Static file error details:", staticError);
      
      // Fallback: Try multiple possible static file locations
      const possiblePaths = [
        path.resolve(__dirname, "..", "client"),             // dist/client (standard deployment build)
        path.resolve(__dirname, "..", "..", "client", "dist"), // client/dist (Vite default)
        path.resolve(process.cwd(), "dist", "client"),        // ./dist/client (absolute path)
        path.resolve(process.cwd(), "client", "dist"),        // ./client/dist (alternative structure)
        path.resolve(process.cwd(), "client", "build"),       // ./client/build (fallback location)
        path.resolve(process.cwd(), "client", "public")       // ./client/public (development location)
      ];

      let foundStaticPath = null;
      let indexHtmlPath = null;
      
      // Find the first valid path with index.html
      for (const checkPath of possiblePaths) {
        if (fs.existsSync(checkPath)) {
          log(`Found potential static directory: ${checkPath}`);
          const indexPath = path.join(checkPath, "index.html");
          if (fs.existsSync(indexPath)) {
            foundStaticPath = checkPath;
            indexHtmlPath = indexPath;
            log(`Found valid index.html at: ${indexPath}`);
            break;
          }
        }
      }
      
      if (foundStaticPath && indexHtmlPath) {
        log(`Serving static files from: ${foundStaticPath}`);
        app.use(express.static(foundStaticPath));
        
        // Direct all other routes to index.html for client-side routing
        app.get('*', (req, res, next) => {
          // Skip API routes
          if (req.path.startsWith('/api/')) {
            return next();
          }
          
          log(`Serving index.html for path: ${req.path}`);
          res.sendFile(indexHtmlPath);
        });
      } else {
        throw new Error("Could not find a valid static directory with index.html");
      }
    }
  } catch (error) {
    console.error("All static file serving methods failed:", error);
    
    // Fallback to basic root handler if static files can't be served
    app.get('/', (req, res) => {
      res.send(`
        <html>
          <head>
            <title>OurCasts Server</title>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <style>
              body { font-family: system-ui, sans-serif; max-width: 800px; margin: 0 auto; padding: 2rem; }
              h1 { color: #0077cc; }
              .status { background: #e6f7ff; padding: 1rem; border-radius: 0.5rem; }
              .footer { margin-top: 2rem; font-size: 0.8rem; color: #666; border-top: 1px solid #eee; padding-top: 1rem; }
              code { background: #f4f4f4; padding: 0.2rem 0.4rem; border-radius: 3px; font-size: 0.9em; }
              .error { color: #cc0000; background: #fff0f0; padding: 1rem; border-radius: 0.5rem; margin: 1rem 0; }
            </style>
          </head>
          <body>
            <h1>OurCasts</h1>
            <div class="status">
              <p>✅ Server is running</p>
              <p>Environment: ${process.env.NODE_ENV || 'development'}</p>
              <p>Server Time: ${new Date().toLocaleString()}</p>
            </div>
            
            <h2>Status</h2>
            <p>The application encountered an issue loading static files. Please check deployment logs for details.</p>
            <p>Try the <a href="/api/health">API health check</a> to verify server status.</p>
            <p>Server diagnostics: <a href="/api/diagnostics">View diagnostics</a></p>
            
            <div class="footer">
              <p>OurCasts © ${new Date().getFullYear()}</p>
            </div>
          </body>
        </html>
      `);
    });
    
    // Also handle all other routes with the same fallback
    app.get('*', (req, res) => {
      // Skip API routes
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'API endpoint not found' });
      }
      
      // Redirect to root for all other routes
      res.redirect('/');
    });
  }

  // Global error handler
  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    console.error(err);
  });

  // Start the server with error handling
  const startServer = async (port: number, retries = 0): Promise<void> => {
    const maxRetries = 5; // Maximum number of port retries
    
    try {
      await new Promise<void>((resolve, reject) => {
        server.listen(port, "0.0.0.0")
          .once('listening', () => {
            const address = server.address();
            const actualPort = typeof address === 'string' ? port : address?.port;
            log(`Production server started on http://0.0.0.0:${actualPort}`);
            // Set environment variable for the actual port being used
            process.env.PORT = actualPort?.toString() || port.toString();
            resolve();
          })
          .once('error', (err: NodeJS.ErrnoException) => {
            if (err.code === 'EADDRINUSE' && retries < maxRetries) {
              log(`Port ${port} is in use, trying ${port + 1}`);
              server.close();
              reject(new Error('RETRY_NEXT_PORT'));
            } else {
              reject(err);
            }
          });
      });
    } catch (error: any) {
      if (error.message === 'RETRY_NEXT_PORT' && retries < maxRetries) {
        return startServer(port + 1, retries + 1);
      }
      throw error;
    }
  };
  
  // Try multiple ports to find an available one
  // Start with port 5000 for Replit workflow compatibility
  const initialPort = parseInt(process.env.PORT || "5000", 10);
  await startServer(initialPort);
  
  return { app, server };
}