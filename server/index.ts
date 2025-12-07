import 'dotenv/config';
import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes.js";
import { calculateCreatorScores } from './scoring';
import { CronJob } from 'cron';
import { setupVite, serveStatic, log } from "./vite";
import { createServer } from "http";
import { AddressInfo } from "net";
import * as net from 'net';
import { startProductionServer } from "./production";
import cors from 'cors';
import passport from 'passport';
import session from 'express-session';
import createMemoryStore from 'memorystore';
import { setupAuth } from './auth';
import cookieParser from 'cookie-parser';
import { initializeCreekCache } from './utils/creek-cache';
import { startCreekCacheJob } from './cron/creek-cache-job';
import { startPriceScraperJob, stopPriceScraperJob } from './cron/price-scraper-job';
import { startLurePriceUpdater } from './cron/lure-price-updater';
import { initScheduler, stopScheduler } from './utils/scheduler';
import { initializeWebSocketServer } from './utils/websocket-manager';
import { initializeDefaultBadges } from './services/initial-badges';
import { startWeatherAlertJob, stopWeatherAlertJob } from './cron/weather-alert-job';
import wordpressRoutes from './routes/wordpress';
import creekRoutes from './routes/creek-routes';
import mediaLibraryRoutes from './routes/media-library-routes';
import priceTrackerRoutes from './routes/price-tracker-routes';
import lurePriceRoutes from './routes/lure-price-routes';
import weatherAlertsRoutes from './routes/weather-alerts';
import weatherAlertsAdminRoutes from './routes/admin-weather-monitoring';
import adminRedirectsRoutes from './routes/admin-redirects';
import pushNotificationRoutes from './routes/push-notifications';
import { redirectMiddleware } from './middleware/redirect-middleware';
import { db } from './db';
import { requireAuth } from './middleware/session-auth';
import * as path from 'path';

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
  
  // Configure trust proxy for rate limiting (MUST be first)
  app.set('trust proxy', 1);

  // Enable CORS for all routes
  app.use(cors({
    origin: true, // Allow all origins
    credentials: true, // Allow credentials (cookies, authorization headers)
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept']
  }));

  // Add security headers with improved cache control
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');

    // Only apply strict no-cache to API routes, allow normal caching for pages
    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    } else {
      res.setHeader('Cache-Control', 'private, max-age=300'); // 5 minutes for pages
    }
    next();
  });

  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));
  app.use(cookieParser());

  // Initialize session + Passport auth stack
  setupAuth(app);
  if (!(passport as any)._strategies?.local) {
    console.warn('Local auth strategy missing at startup');
  } else {
    console.log('Local auth strategy registered');
  }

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
    if (req.isAuthenticated && req.isAuthenticated()) {
      return res.json(req.user);
    }
    return res.json({
      id: -1,
      username: 'guest',
      isAdmin: false,
      role: 'guest',
      emailVerified: false
    });
  });

  // Collection follows endpoint - registered early to avoid catch-all issues
  app.get('/api/collection-follows', requireAuth, async (req, res) => {
    try {
      const result = await db.execute(`
        SELECT 
          cf.id,
          cf.user_id,
          cf.collection_id,
          cf.created_at,
          u.username,
          u.avatar_url,
          c.name as collection_name,
          c.description as collection_description
        FROM collection_follows cf
        LEFT JOIN users u ON cf.user_id = u.id
        LEFT JOIN collections c ON cf.collection_id = c.id
        ORDER BY cf.created_at DESC
      `);

      res.json(result.rows);
    } catch (error) {
      console.error("Error fetching collection follows:", error);
      res.status(500).json({ error: "Failed to fetch collection follows" });
    }
  });

  // Recent comments endpoint - registered early to avoid catch-all issues  
  app.get('/api/comments/recent', requireAuth, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;

      const result = await db.execute(`
        SELECT 
          c.id,
          c.content,
          c.created_at,
          c.updated_at,
          u.id as user_id,
          u.username,
          u.avatar_url,
          cs.id as cast_id,
          cs.title as cast_title
        FROM comments c
        LEFT JOIN users u ON c.user_id = u.id
        LEFT JOIN casts cs ON c.cast_id = cs.id
        ORDER BY c.created_at DESC
        LIMIT ${limit}
      `);

      res.json(result.rows);
    } catch (error) {
      console.error("Error fetching recent comments:", error);
      res.status(500).json({ error: "Failed to fetch recent comments" });
    }
  });

  // Session login endpoint for dev parity with production
  app.post('/api/login', (req, res, next) => {
    console.log('DEVELOPMENT Login request received:', {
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

    // Register weather alerts routes
    app.use('/api/weather', weatherAlertsRoutes);
    app.use('/api/admin/weather-alerts', weatherAlertsAdminRoutes);
    console.log('Weather alerts routes registered');

    // Register redirect management routes
    app.use('/', adminRedirectsRoutes);
    console.log('Redirect management routes registered');

    // Register push notification routes
    app.use('/api/push-notifications', pushNotificationRoutes);
    console.log('Push notification routes registered');

    // Serve static files from public directory BEFORE Vite middleware
    app.use(express.static('public'));

    // Add static file serving for uploads directory
    app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));


    // Register API routes FIRST - this is critical
    // This must happen before any Vite setup
    await registerRoutes(app, server); // Pass the server instance to routes

    // Initialize creek cache and start the background job
    try {
      console.log('Initializing creek cache...');
      await initializeCreekCache();

      // Start the background job to refresh the cache periodically
      startCreekCacheJob();

      // Initialize default badges for creek report gamification
      console.log('Initializing default badges for creek reports...');
      await initializeDefaultBadges();

      // Initialize the scheduler for baseline calculations
      console.log('Initializing background job scheduler...');
      initScheduler();

      // Start the price scraper job for twice-daily price checks
      startPriceScraperJob();

      // Start the automated lure price updater (every 6 hours)
      startLurePriceUpdater();

      // Start the weather alert monitoring job (every 15 minutes)
      startWeatherAlertJob();

      // Set up cleanup for graceful shutdown
      process.on('SIGTERM', () => {
        console.log('SIGTERM received, shutting down schedulers...');
        stopScheduler();
        stopWeatherAlertJob();
        process.exit(0);
      });

      process.on('SIGINT', () => {
        console.log('SIGINT received, shutting down schedulers...');
        stopScheduler();
        stopWeatherAlertJob();
        process.exit(0);
      });
    } catch (error) {
      console.error('Error initializing creek cache:', error);
      // Non-fatal error, continue server startup
    }

    // Add a catch-all for unmatched API routes (but allow registered routes to work)
    app.use('/api/*', (req, res, next) => {
      // Skip catch-all for specific routes that are properly registered
      const skipRoutes = [
        '/api/users/follow',
        '/api/users/unfollow',
        '/api/follows',
        '/api/followers',
        '/api/following',
        '/api/comments/recent',
        '/api/collection-follows'
      ];

      if (skipRoutes.includes(req.path)) {
        return next(); // Let the registered route handle it
      }

      // If we reach here, it means no registered route handled this API request
      // This is a proper 404 for an API endpoint that doesn't exist
      res.status(404).json({
        error: 'API endpoint not found',
        message: `The requested endpoint ${req.path} does not exist`,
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

    // Apply redirect middleware before route validation (with enhanced safety features)
    app.use(redirectMiddleware);

    // Simplified SPA routing - let React handle most routes
    app.use(async (req, res, next) => {
      const path = req.path;

      // Skip API routes and static assets - these are handled by Express
      if (path.startsWith('/api/') || 
          path.startsWith('/auth/') ||
          path.startsWith('/uploads/') ||
          path.startsWith('/public/') || 
          path.startsWith('/assets/') || 
          path.startsWith('/src/') ||
          path.startsWith('/@') ||
          path.startsWith('/node_modules/') ||
          path.includes('.')) {
        return next();
      }

      // For ALL other routes, just pass through to React
      // React Router will handle 404s client-side
      // This ensures new pages work without server changes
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

    // Helper function to find an available port
    const findPort = async (preferredPort: number, maxAttempts = 10): Promise<number> => {
      return new Promise((resolve, reject) => {
        let currentPort = preferredPort;
        let attempts = 0;

        // Keep trying ports until we find an available one or hit max attempts
        const tryPort = () => {
          attempts++;

          // Test server to check if port is available
          const testServer = net.createServer();

          testServer.once('error', (err: NodeJS.ErrnoException) => {
            if (err.code === 'EADDRINUSE') {
              console.log(`Port ${currentPort} in use, trying next port...`);

              // Port in use, try next port
              currentPort++;

              if (attempts >= maxAttempts) {
                reject(new Error(`Could not find available port after ${maxAttempts} attempts`));
              } else {
                testServer.close(() => tryPort());
              }
            } else {
              reject(err);
            }
          });

          testServer.once('listening', () => {
            const foundPort = (testServer.address() as AddressInfo).port;
            testServer.close(() => {
              console.log(`Found available port: ${foundPort}`);
              resolve(foundPort);
            });
          });

          testServer.listen(currentPort, '0.0.0.0');
        };

        tryPort();
      });
    };

    try {
      // In Replit environment, we need port 5000 for the workflow
      const preferredPort = 5000;
      console.log(`Trying to start server on port ${preferredPort}...`);

      // Attempt to start the server directly on the preferred port
      server.once('error', (err: NodeJS.ErrnoException) => {
        if (err.code === 'EADDRINUSE') {
          console.error(`Port ${preferredPort} is already in use. Finding alternative port...`);

          // Find an available port starting at 3000
          findPort(3000)
            .then(availablePort => {
              console.log(`Starting server on alternative port ${availablePort}...`);
              server.listen(availablePort, '0.0.0.0');
            })
            .catch(error => {
              console.error('Failed to find available port:', error);
              process.exit(1);
            });
        } else {
          console.error('Server error:', err);
          process.exit(1);
        }
      });

      server.once('listening', () => {
        const address = server.address() as AddressInfo;
        log(`Server started successfully on port ${address.port}`);
        process.env.PORT = address.port.toString();
      });

      // Listen on preferred port
      server.listen(preferredPort, '0.0.0.0');
    } catch (error) {
      console.error('Error starting server:', error);
      process.exit(1);
    }
  })();

  app.use(wordpressRoutes);
  app.use(creekRoutes);
  app.use(mediaLibraryRoutes);
  app.use('/api', priceTrackerRoutes);
  app.use('/api', lurePriceRoutes);
}