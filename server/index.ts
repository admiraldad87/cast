import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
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
import { setupJwtAuth } from './jwt-auth';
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
import { db } from './db-fixed';
import { verifyToken } from './jwt-auth';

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

  // Collection follows endpoint - registered early to avoid catch-all issues
  app.get('/api/collection-follows', verifyToken, async (req, res) => {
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
  app.get('/api/comments/recent', verifyToken, async (req, res) => {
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

  // Login endpoint - DISABLED: Using JWT authentication instead
  // app.post('/api/login', (req, res, next) => {
  //   console.log("Login request received:", {
  //     username: req.body.username,
  //     hasPassword: !!req.body.password
  //   });

  //   passport.authenticate("local", (err: any, user: any, info: any) => {
  //     if (err) {
  //       console.error("Authentication error:", err);
  //       return res.status(500).json({ error: "Authentication error", message: err.message });
  //     }

  //     if (!user) {
  //       console.log("Authentication failed:", info?.message);
  //       return res.status(401).json({ error: "Authentication failed", message: info?.message ?? "Invalid credentials" });
  //     }

  //     req.logIn(user, (err: any) => {
  //       if (err) {
  //         console.error("Login error:", err);
  //         return res.status(500).json({ error: "Login error", message: err.message });
  //       }

  //       console.log("Login successful for user:", user.username);
  //       return res.json({ 
  //         ok: true,
  //         user: {
  //           id: user.id,
  //           username: user.username,
  //           email: user.email,
  //           isAdmin: user.isAdmin,
  //           avatarUrl: user.avatarUrl
  //         }
  //       });
  //     });
  //   })(req, res, next);
  // });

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

    // Route validation middleware - validate paths before serving React app
    app.use(async (req, res, next) => {
      const path = req.path;
      
      // Skip validation for API routes (already handled above)
      if (path.startsWith('/api/')) {
        return next();
      }
      
      // Skip validation for static assets and Vite dev files
      if (path.startsWith('/public/') || 
          path.startsWith('/assets/') || 
          path.startsWith('/src/') ||
          path.startsWith('/@vite/') ||
          path.startsWith('/@react-refresh') ||
          path.startsWith('/@fs/') ||
          path.startsWith('/node_modules/') ||
          path.includes('.') && (path.endsWith('.js') || path.endsWith('.css') || path.endsWith('.png') || path.endsWith('.jpg') || path.endsWith('.svg') || path.endsWith('.ico') || path.endsWith('.json') || path.endsWith('.txt') || path.endsWith('.xml') || path.endsWith('.tsx') || path.endsWith('.ts') || path.endsWith('.map') || path.endsWith('.woff') || path.endsWith('.woff2') || path.endsWith('.ttf') || path.endsWith('.eot'))) {
        return next();
      }
      
      // console.log(`🔍 Route validation: Testing path "${path}"`);
      
      // Define valid route patterns based on React Router configuration
      const validRoutePatterns = [
        // Static routes
        { pattern: /^\/$/,  exact: true },                             // Home page
        { pattern: /^\/login$/,  exact: true },                        // Login
        { pattern: /^\/register$/,  exact: true },                     // Register
        { pattern: /^\/auth-test$/,  exact: true },                    // Auth test
        { pattern: /^\/maintenance$/,  exact: true },                  // Maintenance
        { pattern: /^\/add-cast$/,  exact: true },                     // Add cast
        { pattern: /^\/creators$/,  exact: true },                     // Creators list
        { pattern: /^\/profile$/,  exact: true },                      // Profile
        { pattern: /^\/collections$/,  exact: true },                  // Collections
        { pattern: /^\/casts$/,  exact: true },                        // Casts list
        { pattern: /^\/creeks$/,  exact: true },                       // Creeks list
        { pattern: /^\/lures$/,  exact: true },                        // Lures list
        { pattern: /^\/tournaments$/,  exact: true },                  // Tournaments list
        { pattern: /^\/tournaments\/create$/,  exact: true },          // Create tournament
        { pattern: /^\/catches$/,  exact: true },                      // Catches
        { pattern: /^\/forum$/,  exact: true },                        // Forum
        { pattern: /^\/tutorials$/,  exact: true },                    // Tutorials
        { pattern: /^\/my-tournaments$/,  exact: true },               // My tournaments
        { pattern: /^\/notifications$/,  exact: true },                // Notifications
        { pattern: /^\/notification-settings$/,  exact: true },        // Notification Settings
        { pattern: /^\/notifications-test$/,  exact: true },           // Notifications test
        { pattern: /^\/creator-dashboard$/,  exact: true },            // Creator dashboard
        { pattern: /^\/create-tournament$/,  exact: true },            // Create tournament
        { pattern: /^\/user-tutorials$/,  exact: true },               // User tutorials
        { pattern: /^\/weather$/,  exact: true },                      // Weather page
        { pattern: /^\/bass-coins$/,  exact: true },                   // Bass Coins page
        { pattern: /^\/facebook-integration$/,  exact: true },          // Facebook integration
        { pattern: /^\/tiktok-integration$/,  exact: true },            // TikTok integration
        { pattern: /^\/striketime$/,  exact: true },                   // StrikeTime fishing horoscope
        { pattern: /^\/forgot-password$/,  exact: true },              // Root-level forgot password
        
        // CMS Pages
        { pattern: /^\/p\/[^\/]+$/,  exact: false },                   // CMS page /p/:slug
        
        // Dynamic routes with parameters
        { pattern: /^\/creator\/\d+$/,  exact: false },                // Creator detail /creator/:id
        { pattern: /^\/creek\/[A-Za-z]{2}\/[^\/]+$/,  exact: false },   // Creek detail /creek/:state/:name
        { pattern: /^\/creek\/\d+$/,  exact: false },                  // Creek detail /creek/:id
        { pattern: /^\/lure\/[^\/]+\/[^\/]+\/[^\/]+$/,  exact: false }, // Lure detail /lure/:species/:maker/:name
        { pattern: /^\/lure\/[^\/]+\/[^\/]+\/\d+$/,  exact: false },   // Lure detail /lure/:brand/:name/:id
        { pattern: /^\/lures\/[\w-]+$/,  exact: false },               // Lure detail /lures/:id or /lures/:slug
        { pattern: /^\/tournaments\/\d+\/edit$/,  exact: false },      // Edit tournament
        { pattern: /^\/tournaments\/\d+$/,  exact: false },            // Tournament detail
        { pattern: /^\/tournament\/\d+$/,  exact: false },             // Tournament public
        { pattern: /^\/tournament\/\d+\/submit$/,  exact: false },     // Tournament submit
        { pattern: /^\/collection\/\d+$/,  exact: false },            // Collection detail
        { pattern: /^\/cast\/\d+$/,  exact: false },                  // Cast detail
        { pattern: /^\/user\/\d+$/,  exact: false },                  // User profile
        
        // Admin routes
        { pattern: /^\/admin$/,  exact: true },                        // Admin dashboard
        { pattern: /^\/admin\/dashboard$/,  exact: true },             // Admin dashboard alternate route
        { pattern: /^\/admin\/lures$/,  exact: true },                 // Admin lures
        { pattern: /^\/admin\/lures\/edit\/\d+$/,  exact: false },     // Edit lure
        { pattern: /^\/admin\/cron-jobs$/,  exact: true },             // Cron jobs
        { pattern: /^\/admin\/documentation$/,  exact: true },         // Documentation
        { pattern: /^\/admin\/tournaments$/,  exact: true },           // Admin tournaments
        { pattern: /^\/admin\/tournament\/\d+$/,  exact: false },      // Tournament detail
        { pattern: /^\/admin\/pages$/,  exact: true },                 // Pages admin
        { pattern: /^\/admin\/pages\/new$/,  exact: true },            // New page
        { pattern: /^\/admin\/seo$/,  exact: true },                   // SEO manager
        { pattern: /^\/admin\/users$/,  exact: true },                 // Users admin
        { pattern: /^\/admin\/categories$/,  exact: true },            // Categories
        { pattern: /^\/admin\/settings$/,  exact: true },              // Settings
        { pattern: /^\/admin\/theme$/,  exact: true },                 // Theme
        { pattern: /^\/admin\/notifications$/,  exact: true },         // Notifications
        { pattern: /^\/admin\/merchandise-sources$/,  exact: true },   // Merchandise sources
        { pattern: /^\/admin\/media$/,  exact: true },                 // Media manager
        { pattern: /^\/admin\/site-settings$/,  exact: true },         // Site settings
        { pattern: /^\/admin\/permissions$/,  exact: true },           // Permissions
        { pattern: /^\/admin\/bass-coins$/,  exact: true },            // Bass coins
        { pattern: /^\/admin\/menu$/,  exact: true },                  // Menu
        { pattern: /^\/admin\/creators$/,  exact: true },              // Admin creators
        { pattern: /^\/admin\/creator-types$/,  exact: true },         // Creator types
        { pattern: /^\/admin\/creator-levels$/,  exact: true },        // Creator levels
        { pattern: /^\/admin\/creator-import$/,  exact: true },        // Creator import
        { pattern: /^\/admin\/casts$/,  exact: true },                 // Admin casts
        { pattern: /^\/admin\/email$/,  exact: true },                 // Email
        { pattern: /^\/admin\/roadmap$/,  exact: true },               // Roadmap
        { pattern: /^\/admin\/tutorial-management$/,  exact: true },   // Tutorial management
        { pattern: /^\/admin\/faq-management$/,  exact: true },        // FAQ management
        { pattern: /^\/admin\/lazy-load-manager$/,  exact: true },     // Lazy load manager
        { pattern: /^\/admin\/achievements$/,  exact: true },          // Achievements
        { pattern: /^\/admin\/creeks$/,  exact: true },                // Creek management
        { pattern: /^\/admin\/creek-baseline$/,  exact: true },        // Creek baseline
        { pattern: /^\/admin\/themes$/,  exact: true },                // Themes
        { pattern: /^\/admin\/theme-management$/,  exact: true },      // Theme management
        { pattern: /^\/admin\/seo-manager$/,  exact: true },           // SEO manager
        { pattern: /^\/admin\/blog-categories$/,  exact: true },       // Blog categories
        { pattern: /^\/admin\/verification-requests$/,  exact: true }, // Verification requests
        { pattern: /^\/admin\/testing-reports$/,  exact: true },       // Testing reports
        { pattern: /^\/admin\/redirects$/,  exact: true },            // Redirect management
      ];
      
      // Check if the path matches any valid route pattern
      let isValidRoute = false;
      let needsDatabaseValidation = false;
      let validationParams = null;
      
      for (const { pattern } of validRoutePatterns) {
        const match = pattern.test(path);
        if (match) {
          // console.log(`✅ Route validation: "${path}" matched pattern ${pattern}`);
          isValidRoute = true;
          
          // Check if this route needs database validation for dynamic parameters
          if (path.match(/^\/creator\/\d+$/)) {
            needsDatabaseValidation = true;
            validationParams = { type: 'creator', id: path.split('/')[2] };
          } else if (path.match(/^\/lures\/[\w-]+$/)) {
            // Allow both numeric IDs and slugs for lures (keitech-swing-impact-fat)
            needsDatabaseValidation = false; // Skip validation for now since slugs are complex
            // validationParams = { type: 'lure', id: path.split('/')[2] };
          } else if (path.match(/^\/tournament\/\d+$/) || path.match(/^\/tournaments\/\d+$/)) {
            needsDatabaseValidation = true;
            validationParams = { type: 'tournament', id: path.split('/')[2] };
          } else if (path.match(/^\/collection\/\d+$/)) {
            needsDatabaseValidation = true;
            validationParams = { type: 'collection', id: path.split('/')[2] };
          } else if (path.match(/^\/cast\/\d+$/)) {
            needsDatabaseValidation = true;
            validationParams = { type: 'cast', id: path.split('/')[2] };
          } else if (path.match(/^\/user\/\d+$/)) {
            needsDatabaseValidation = true;
            validationParams = { type: 'user', id: path.split('/')[2] };
          }
          // Note: Creek routes are complex due to state/name variations, skipping database validation for now
          break;
        }
      }
      
      if (!isValidRoute) {
        // console.log(`❌ Route validation: "${path}" did not match any pattern - returning 404`);
        return res.status(404).json({
          error: 'Page not found',
          message: `The requested page '${path}' does not exist`,
          path: path,
          timestamp: new Date().toISOString()
        });
      }
      
      // If route needs database validation, check if the resource exists
      if (needsDatabaseValidation && validationParams) {
        try {
          let exists = false;
          
          switch (validationParams.type) {
            case 'creator':
              const creator = await db.execute(`SELECT id FROM creators WHERE id = ${validationParams.id} LIMIT 1`);
              exists = creator.rows.length > 0;
              break;
              

              
            case 'lure':
              const lure = await db.execute(`SELECT id FROM lures WHERE id = ${validationParams.id} LIMIT 1`);
              exists = lure.rows.length > 0;
              break;
              
            case 'tournament':
              const tournament = await db.execute(`SELECT id FROM tournaments WHERE id = ${validationParams.id} LIMIT 1`);
              exists = tournament.rows.length > 0;
              break;
              
            case 'collection':
              const collection = await db.execute(`SELECT id FROM collections WHERE id = ${validationParams.id} LIMIT 1`);
              exists = collection.rows.length > 0;
              break;
              
            case 'cast':
              const cast = await db.execute(`SELECT id FROM casts WHERE id = ${validationParams.id} LIMIT 1`);
              exists = cast.rows.length > 0;
              break;
              
            case 'user':
              const user = await db.execute(`SELECT id FROM users WHERE id = ${validationParams.id} LIMIT 1`);
              exists = user.rows.length > 0;
              break;
          }
          
          if (!exists) {
            // console.log(`❌ Route validation: "${path}" - ${validationParams.type} ${validationParams.id || validationParams.name} not found in database - returning 404`);
            
            // Custom error messages for different resource types
            const errorMessages = {
              creator: `Creator with ID ${validationParams.id} does not exist. Browse available creators or check if the creator ID is correct.`,
              lure: `Lure with ID ${validationParams.id} does not exist. Visit our lures catalog to explore available fishing lures.`,
              tournament: `Tournament with ID ${validationParams.id} does not exist. Check our tournaments page for active competitions.`,
              collection: `Collection with ID ${validationParams.id} does not exist. Browse available collections or verify the collection ID.`,
              cast: `Cast with ID ${validationParams.id} does not exist. This fishing report may have been removed or the ID is incorrect.`,
              user: `User with ID ${validationParams.id} does not exist. This user profile may be private or the ID is incorrect.`
            };
            
            return res.status(404).json({
              error: 'Page not found',
              message: errorMessages[validationParams.type] || `The requested ${validationParams.type.replace('_', ' ')} does not exist`,
              resourceType: validationParams.type,
              resourceId: validationParams.id,
              path: path,
              timestamp: new Date().toISOString(),
              suggestions: getSuggestions(validationParams.type)
            });
          }
          
          // console.log(`✅ Route validation: "${path}" - ${validationParams.type} exists in database`);
        } catch (error) {
          // console.error(`⚠️ Route validation: Database check failed for "${path}":`, error);
          // On database error, allow the route through to avoid breaking the site
          // The React app will handle the 404 client-side
        }
      }
      
      // console.log(`✅ Route validation: "${path}" is valid - serving React app`);
      // Valid route, continue to Vite to serve React app
      next();
    });
    
    // Helper function to provide suggestions for different resource types
    function getSuggestions(resourceType: string) {
      const suggestions = {
        creator: [
          "Browse all creators at /creators",
          "Search for creators using the search functionality",
          "Check if the creator ID is spelled correctly"
        ],
        lure: [
          "Browse our lure catalog at /lures", 
          "Search for specific lures using filters",
          "Check if the lure ID is correct"
        ],
        tournament: [
          "View active tournaments at /tournaments",
          "Check the tournament calendar for upcoming events",
          "Verify the tournament ID is correct"
        ],
        collection: [
          "Browse all collections at /collections",
          "Create your own collection",
          "Check if the collection ID is correct"
        ],
        cast: [
          "Browse recent casts on the home page",
          "View catches at /catches",
          "Check if the cast ID is correct"
        ],
        user: [
          "Browse community members",
          "Check if the user ID is correct",
          "This profile may be set to private"
        ]
      };
      
      return suggestions[resourceType] || ["Return to the home page", "Use the navigation menu to find what you're looking for"];
    }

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