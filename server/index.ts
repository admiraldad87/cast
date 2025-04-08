import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { calculateCreatorScores } from './scoring';
import { CronJob } from 'cron';
import { setupVite, serveStatic, log } from "./vite";
import { createServer } from "http";
import { AddressInfo } from "net";
import { startProductionServer } from "./production";
import cors from 'cors';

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
  
  // Add dedicated API middleware for handling API routes
  app.use('/api/*', (req, res, next) => {
    // Mark as API request
    res.locals.isApiRoute = true;
    
    // Set appropriate headers
    res.setHeader('Content-Type', 'application/json');
    
    // Special header for Vite to indicate this should not be handled by its middleware
    res.setHeader('X-API-Route', 'true');
    
    console.log(`API request received: ${req.method} ${req.path}`);
    
    // Continue to actual route handler
    next();
  });
  
  // Add a middleware specifically to prevent Vite from intercepting API routes
  app.use((req, res, next) => {
    // Check if the request is for an API route
    if (req.path.startsWith('/api/')) {
      // Set a flag that our custom middleware can check later
      req.headers['x-api-request'] = 'true';
    }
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

  (async () => {
    // Create a single HTTP server instance
    const server = createServer(app);
    
    // Register API routes first 
    registerRoutes(app);
    
    // Add bypass middleware for API routes before Vite
    app.use((req, res, next) => {
      // If this is an API route, and it's not already handled
      if (req.path.startsWith('/api/') && !res.headersSent) {
        // API routes should only be handled by Express, not by Vite
        res.locals.skipVite = true; 
        
        // Ensure proper JSON content type
        res.setHeader('Content-Type', 'application/json');
        
        // Skip the Vite catch-all middleware
        return next('route');
      }
      next();
    });
    
    // Add a middleware to avoid Vite handling for API routes
    app.use((req, res, next) => {
      if (req.headers['x-api-request'] === 'true' || req.path.startsWith('/api/')) {
        // Skip the Vite middleware for API requests
        return next('route');
      }
      next();
    });
    
    // Setup vite for development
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
        const maxRetries = 10; // Maximum number of port retries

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
      // Try port 5000 first (for Replit workflow), then fall back to others
      const initialPort = parseInt(process.env.PORT || "5000", 10);
      await startServer(initialPort);
    } catch (error) {
      console.error('Failed to start server:', error);
      process.exit(1);
    }
  })();
}