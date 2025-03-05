
import fs from 'fs';
import path from 'path';
import { Express, Request, Response, NextFunction } from 'express';

const LOG_FILE_PATH = path.join(process.cwd(), 'server.log');

// Ensure log file exists
try {
  if (!fs.existsSync(LOG_FILE_PATH)) {
    fs.writeFileSync(LOG_FILE_PATH, '');
  }
} catch (error) {
  console.error('Failed to create log file:', error);
}

// Override console.log and console.error to also write to file
const originalConsoleLog = console.log;
const originalConsoleError = console.error;

console.log = function(...args) {
  // Call original console.log
  originalConsoleLog.apply(console, args);
  
  // Write to file
  const timestamp = new Date().toISOString();
  const message = args.map(arg => 
    typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
  ).join(' ');
  
  try {
    fs.appendFileSync(LOG_FILE_PATH, `[LOG] ${timestamp}: ${message}\n`);
  } catch (error) {
    originalConsoleError('Failed to write to log file:', error);
  }
};

console.error = function(...args) {
  // Call original console.error
  originalConsoleError.apply(console, args);
  
  // Write to file
  const timestamp = new Date().toISOString();
  const message = args.map(arg => 
    typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
  ).join(' ');
  
  try {
    fs.appendFileSync(LOG_FILE_PATH, `[ERROR] ${timestamp}: ${message}\n`);
  } catch (error) {
    originalConsoleError('Failed to write to log file:', error);
  }
};

// Express middleware for logging requests and responses
export function setupLogger(app: Express) {
  app.use((req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    const method = req.method;
    const url = req.originalUrl || req.url;
    
    // Log request
    console.log(`Request: ${method} ${url}`);
    
    // Capture response
    const originalEnd = res.end;
    res.end = function(chunk?: any, encoding?: any, callback?: any) {
      const duration = Date.now() - start;
      const statusCode = res.statusCode;
      
      // Log response
      console.log(`Response: ${method} ${url} ${statusCode} ${duration}ms`);
      
      // Call original end
      return originalEnd.call(this, chunk, encoding, callback);
    } as any;
    
    next();
  });
}

export default setupLogger;
