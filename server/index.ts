import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { calculateCreatorScores } from './scoring';
import { CronJob } from 'cron';
import { setupVite, serveStatic, log } from "./vite";
import { createServer } from "http";
import { AddressInfo } from "net";
import { startProductionServer } from "./production";
import cors from 'cors';
import passport from 'passport';
import session from 'express-session';
import createMemoryStore from 'memorystore';
import { setupAuth } from './auth';
import { setupJwtAuth } from './jwt-auth';
import cookieParser from 'cookie-parser';
import { initializeCreekCache } from './utils/creek-cache';
import { startCreekCacheJob } from './cron/creek-cache-job';
import { initScheduler, stopScheduler } from './utils/scheduler';
import { initializeWebSocketServer } from './utils/websocket-manager';

// Run scoring every 15 days at midnight
new CronJob('0 0 */15 * *', calculateCreatorScores, null, true);

// Determine if we're in production mode
const isProduction = process.env.NODE_ENV === 'production';

if (isProduction) {
  // In production mode, use the production server setup
  console.log('Starting server in PRODUCTION mode');
  startProductionServer().catch(error => {
    console.error('Failed to start production server:', error);
    process.exit(1);
  });
} else {
  // In development mode, use the development server setup
  console.log('Starting server in DEVELOPMENT mode');
  
  // Initialize the express app for development
  const app = express();
  
  // Enable CORS for all routes
  app.use(cors({
    origin: true, // Allow all origins
    credentials: true, // Allow credentials (cookies, authorization headers)
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept']
  }));
  
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));
  app.use(cookieParser());
  
  // Setup JWT authentication (more consistent between environments)
  setupJwtAuth(app);
  
  // Set up session handling
  const MemoryStore = createMemoryStore(session);
  const sessionSettings = {
    secret: process.env.REPL_ID || "fishing-app",
    resave: true,
    saveUninitialized: true,
    cookie: {
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      secure: process.env.NODE_ENV === 'production'
    },
    store: new MemoryStore({
      checkPeriod: 86400000,
    }),
  };
  
  if (app.get("env") === "production") {
    app.set("trust proxy", 1);
    sessionSettings.cookie.secure = true;
  }
  
  app.use(session(sessionSettings));
  
  // Initialize Passport for authentication
  app.use(passport.initialize());
  app.use(passport.session());
  
  // Set up the authentication strategies and serialization
  setupAuth(app);
  
  // Define a special handler for all API routes with higher priority
  // This ensures Express handles API requests before Vite gets a chance to
  app.use('/api', (req, res, next) => {
    // Set important flags for API request identification
    res.locals.isApiRoute = true;
    req.headers['x-api-request'] = 'true';
    
    // Force application/json Content-Type for all API responses
    res.set({
      'Content-Type': 'application/json',
      'X-API-Route': 'true',
      // Disable caching for API requests
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
      'Surrogate-Control': 'no-store'
    });
    
    // Log the API request
    console.log(`API request received: ${req.method} ${req.originalUrl}`);
    
    // Continue to specific route handler
    next();
  });
  
  // Add critical API endpoints directly here to ensure they work
  // User endpoint for authentication status
  app.get('/api/user', (req, res) => {
    if (req.isAuthenticated()) {
      // User is authenticated, return user info
      return res.json(req.user);
    }
    // User is not authenticated, return guest user object
    return res.json({
      id: -1,
      username: 'guest',
      isAdmin: false,
      role: 'guest',
      emailVerified: false
    });
  });
  
  // Login endpoint
  app.post('/api/login', (req, res, next) => {
    console.log("Login request received:", {
      username: req.body.username,
      hasPassword: !!req.body.password
    });

    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) {
        console.error("Authentication error:", err);
        return res.status(500).json({ error: "Authentication error", message: err.message });
      }

      if (!user) {
        console.log("Authentication failed:", info?.message);
        return res.status(401).json({ error: "Authentication failed", message: info?.message ?? "Invalid credentials" });
      }

      req.logIn(user, (err: any) => {
        if (err) {
          console.error("Login error:", err);
          return res.status(500).json({ error: "Login error", message: err.message });
        }

        console.log("Login successful for user:", user.username);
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
  
  // Logout endpoint
  app.post('/api/logout', (req, res) => {
    req.logout((err: any) => {
      if (err) {
        return res.status(500).json({ error: "Logout failed", message: err.message });
      }
      res.json({ ok: true });
    });
  });

  // Set proper MIME types
  express.static.mime.define({
    'application/javascript': ['js', 'mjs', 'jsx', 'ts', 'tsx'],
    'text/javascript': ['js', 'mjs', 'jsx', 'ts', 'tsx'],
    'image/svg+xml': ['svg']
  });
  
  // Serve static files from public directory
  app.use('/public', express.static('public'));
  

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

  (async () => {
    // Create a single HTTP server instance
    const server = createServer(app);
    
    // Initialize WebSocket server (must happen before registering routes)
    initializeWebSocketServer(server);
    console.log('WebSocket server initialized');
    
    // Register API routes FIRST - this is critical
    // This must happen before any Vite setup
    await registerRoutes(app, server); // Pass the server instance to routes

    // Initialize creek cache and start the background job
    try {
      console.log('Initializing creek cache...');
      await initializeCreekCache();
      
      // Start the background job to refresh the cache periodically
      startCreekCacheJob();
      
      // Initialize the scheduler for baseline calculations
      console.log('Initializing background job scheduler...');
      initScheduler();
      
      // Set up cleanup for graceful shutdown
      process.on('SIGTERM', () => {
        console.log('SIGTERM received, shutting down schedulers...');
        stopScheduler();
        process.exit(0);
      });
      
      process.on('SIGINT', () => {
        console.log('SIGINT received, shutting down schedulers...');
        stopScheduler();
        process.exit(0);
      });
    } catch (error) {
      console.error('Error initializing creek cache:', error);
      // Non-fatal error, continue server startup
    }

    // Add a custom route handler to capture any unhandled API routes
    // This will ensure API routes never fall through to Vite middleware
    app.all('/api/*', (req, res) => {
      // If we got here, the route exists but wasn't handled by any specific logic
      // or the route doesn't exist
      res.status(404).json({
        error: 'API endpoint not found',
        message: `The requested endpoint ${req.path} does not exist or is not implemented`,
        path: req.path,
        method: req.method
      });
    });
    
    // Add another barrier to prevent Vite from handling API routes
    app.use((req, res, next) => {
      // If this is an API request, we should never reach Vite
      if (req.path.startsWith('/api/')) {
        console.log(`WARNING: API request almost reached Vite: ${req.method} ${req.path}`);
        return res.status(500).json({ 
          error: 'API routing error',
          message: 'API request incorrectly routed'
        });
      }
      // Not an API route, continue to Vite
      next();
    });
    
    // Setup vite for development (after all API routes are registered)
    await setupVite(app, server);

    // Global error handler
    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";

      res.status(status).json({ message });
      console.error(err);
    });

    // Start the server with error handling
    const startServer = (port: number, retries = 0): Promise<void> => {
      return new Promise<void>((resolve, reject) => {
        const maxRetries = 3; // Maximum number of port retries
        
        // Read port from environment variable or fallback to provided port
        const envPort = process.env.PORT ? parseInt(process.env.PORT, 10) : port;
        const portToUse = isNaN(envPort) ? port : envPort;
        
        // Log which port we're using
        console.log(`Attempting to start server on port ${portToUse}`);
        
        // For workflow compatibility, try to handle port 5000 conflicts
        if (portToUse === 5000) {
          try {
            const { execSync } = require('child_process');
            console.log('Checking if port 5000 is in use...');
            try {
              const result = execSync('lsof -i :5000 -t').toString().trim();
              if (result) {
                console.log(`Found process using port 5000, PID: ${result}`);
                console.log('Trying alternative port 5002...');
                // Instead of killing the process, use our alternative port
                return startServer(5002, retries);
              }
            } catch (e) {
              // lsof might not be available, try netstat on Linux
              try {
                execSync('netstat -tulpn | grep 5000');
                console.log('Port 5000 appears to be in use (netstat check)');
                console.log('Trying alternative port 5002...');
                return startServer(5002, retries);
              } catch (netstatError) {
                // Even netstat failed, just assume the port is in use
                console.log('Unable to check port status, attempting alternative port 5002...');
                return startServer(5002, retries);
              }
            }
          } catch (error) {
            console.log('Error checking port 5000, trying alternative port 5002...');
            return startServer(5002, retries);
          }
        }

        server.listen(port, "0.0.0.0")
          .once('listening', () => {
            const address = server.address() as AddressInfo;
            log(`Server started successfully on port ${address.port}`);
            // Set environment variable for the actual port being used
            process.env.PORT = address.port.toString();
            resolve();
          })
          .once('error', (err: NodeJS.ErrnoException) => {
            if (err.code === 'EADDRINUSE') {
              if (retries < maxRetries) {
                log(`Port ${port} is in use, trying ${port + 1}`);
                server.close();
                startServer(port + 1, retries + 1).then(resolve).catch(reject);
              } else {
                reject(new Error(`Failed to find an available port after ${maxRetries} retries`));
              }
            } else {
              reject(err);
            }
          });
      });
    };

    try {
      // Use the port from environment variable or fallback
      const envPort = process.env.PORT ? parseInt(process.env.PORT, 10) : 5000;
      const port = isNaN(envPort) ? 5002 : envPort; // Default to 5002 if parsing fails
      
      console.log(`Attempting to start server on port ${port}`);
      
      // Force close the server if error occurs to ensure clean restart
      server.listen(port, "0.0.0.0")
        .once('listening', () => {
          const address = server.address() as AddressInfo;
          log(`Server started successfully on port ${address.port}`);
          // Set environment variable for the actual port being used
          process.env.PORT = address.port.toString();
        })
        .once('error', (err: NodeJS.ErrnoException) => {
          if (err.code === 'EADDRINUSE') {
            const newPort = 5002; // Fallback to 5002 if original port is in use
            console.log(`Port ${port} is in use, trying ${newPort} instead...`);
            server.listen(newPort, "0.0.0.0")
              .once('listening', () => {
                const address = server.address() as AddressInfo;
                log(`Server started successfully on port ${address.port}`);
                process.env.PORT = address.port.toString();
              })
              .once('error', (fallbackErr: NodeJS.ErrnoException) => {
                console.error(`Critical error on fallback port ${newPort}:`, fallbackErr.message);
                process.exit(1);
              });
          } else {
            console.error(`Critical error on port ${port}:`, err.message);
            process.exit(1);
          }
        });
    } catch (error) {
      console.error('Failed to start server:', error);
      process.exit(1);
    }
  })();
}