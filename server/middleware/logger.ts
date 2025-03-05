
import { Express, Request, Response, NextFunction } from "express";
import fs from 'fs';
import path from 'path';

const LOG_FILE_PATH = path.join(process.cwd(), 'server.log');

// Ensure log file exists
if (!fs.existsSync(LOG_FILE_PATH)) {
  fs.writeFileSync(LOG_FILE_PATH, '');
}

// Function to log messages to file
export function logToFile(message: string): void {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] ${message}\n`;
  
  fs.appendFile(LOG_FILE_PATH, logMessage, (err) => {
    if (err) {
      console.error('Error writing to log file:', err);
    }
  });
}

// Setup logger middleware
export function setupLogger(app: Express): void {
  // Log all requests
  app.use((req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    const path = req.path;
    
    // Capture original methods to intercept their output
    const originalSend = res.send;
    const originalJson = res.json;
    
    let responseBody: any;
    
    // Override send method
    res.send = function(body: any): Response {
      responseBody = body;
      return originalSend.call(this, body);
    };
    
    // Override json method
    res.json = function(body: any): Response {
      responseBody = body;
      return originalJson.call(this, body);
    };
    
    // After response is sent
    res.on('finish', () => {
      const duration = Date.now() - start;
      const statusCode = res.statusCode;
      
      // Log request details
      let logMessage = `${req.method} ${path} ${statusCode} ${duration}ms`;
      
      // Add request body for non-GET requests if present
      if (req.method !== 'GET' && req.body && Object.keys(req.body).length > 0) {
        try {
          const bodyStr = JSON.stringify(req.body);
          if (bodyStr.length < 500) {  // Only log if not too large
            logMessage += ` Request: ${bodyStr}`;
          } else {
            logMessage += ` Request: [Large Body]`;
          }
        } catch (e) {
          // Ignore errors in stringifying body
        }
      }
      
      // Add response body if present and not too large
      if (responseBody) {
        try {
          let responseStr: string;
          
          if (typeof responseBody === 'string') {
            // Try to parse as JSON if it looks like JSON
            if (responseBody.startsWith('{') || responseBody.startsWith('[')) {
              try {
                responseStr = JSON.stringify(JSON.parse(responseBody));
              } catch {
                responseStr = responseBody;
              }
            } else {
              responseStr = responseBody;
            }
          } else {
            responseStr = JSON.stringify(responseBody);
          }
          
          if (responseStr.length < 500) {  // Only log if not too large
            logMessage += ` Response: ${responseStr}`;
          } else {
            logMessage += ` Response: [Large Body]`;
          }
        } catch (e) {
          // Ignore errors in stringifying response
        }
      }
      
      // Log to file
      logToFile(logMessage);
      
      // Also log errors to console
      if (statusCode >= 400) {
        console.error(logMessage);
      }
    });
    
    next();
  });
  
  // Log uncaught exceptions
  process.on('uncaughtException', (error) => {
    logToFile(`UNCAUGHT EXCEPTION: ${error.message}\n${error.stack}`);
    console.error('Uncaught Exception:', error);
  });
  
  // Log unhandled promise rejections
  process.on('unhandledRejection', (reason, promise) => {
    logToFile(`UNHANDLED REJECTION: ${reason}`);
    console.error('Unhandled Rejection:', reason);
  });
}

// Export a simple log function for use elsewhere in the app
export function log(message: string): void {
  console.log(message);
  logToFile(message);
}
