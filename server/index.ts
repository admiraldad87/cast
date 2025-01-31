
import express from "express";
import { checkDatabaseConnection } from "@db";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic } from "./vite";
import { createServer } from "http";

const app = express();
const server = createServer(app);
app.use(express.json());

// Dev environment: Use Vite middleware
if (process.env.NODE_ENV !== "production") {
  setupVite(app, server);
} else {
  // Production: Serve static files
  serveStatic(app);
}

// Initialize server
(async () => {
  try {
    const dbConnected = await checkDatabaseConnection();
    if (!dbConnected) {
      app.get('*', (_req, res) => {
        res.status(503).send(`
          <html>
            <head>
              <style>
                body {
                  display: flex;
                  flex-direction: column;
                  align-items: center;
                  justify-content: center;
                  height: 100vh;
                  margin: 0;
                  font-family: system-ui, -apple-system, sans-serif;
                  background: #f0f0f0;
                }
                img {
                  max-width: 300px;
                  margin-bottom: 20px;
                }
                h1 {
                  color: #333;
                  text-align: center;
                }
              </style>
            </head>
            <body>
              <img src="https://i.imgur.com/aNxcuNJ.png" alt="Fish with construction hat"/>
              <h1>Database is currently unavailable.<br>Please try again later.</h1>
            </body>
          </html>
        `);
      });
    } else {
      registerRoutes(app);
    }

    // Start the server
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server started successfully on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
})();
