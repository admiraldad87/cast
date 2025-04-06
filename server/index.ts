import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { calculateCreatorScores } from './scoring';
import { CronJob } from 'cron';
import { setupVite, serveStatic, log } from "./vite";
import { createServer } from "http";
import { AddressInfo } from "net";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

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

// Run scoring every 15 days at midnight
new CronJob('0 0 */15 * *', calculateCreatorScores, null, true);

// Function to start the server - exported for deployment
export async function startServer(): Promise<void> {
  // Create a single HTTP server instance
  const server = createServer(app);

  // Register routes with the same server instance
  registerRoutes(app);

  // Global error handler
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    console.error(err);
  });

  // Setup vite in development or serve static files in production
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Start the server with error handling
  const startServerInternal = (port: number, retries = 0): Promise<void> => {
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
              startServerInternal(port + 1, retries + 1).then(resolve).catch(reject);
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
    const initialPort = parseInt(process.env.PORT || "5000", 10);
    await startServerInternal(initialPort);
    return Promise.resolve();
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Auto-start the server when this file is executed directly
// Modified to work in both ESM and CommonJS environments
const isMainModule = typeof require !== 'undefined' 
  ? require.main === module
  : import.meta.url === `file://${process.argv[1]}`;

if (isMainModule) {
  startServer().catch(err => {
    console.error('Server failed to start:', err);
    process.exit(1);
  });
}