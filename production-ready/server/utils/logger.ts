/**
 * Enhanced Logging Utility
 * 
 * This module provides standardized logging across the application with
 * timestamps, log levels, and consistent formatting.
 */

// Log levels
const LOG_LEVELS = {
  DEBUG: 'DEBUG',
  INFO: 'INFO',
  WARN: 'WARN',
  ERROR: 'ERROR',
};

// Configure log level based on environment
const currentLogLevel = process.env.NODE_ENV === 'production' 
  ? LOG_LEVELS.INFO 
  : LOG_LEVELS.DEBUG;

// Determine if a message should be logged based on its level
function shouldLog(level: string): boolean {
  const levels = Object.values(LOG_LEVELS);
  const currentLevelIndex = levels.indexOf(currentLogLevel);
  const messageLevelIndex = levels.indexOf(level);
  
  // Log the message if its level is equal to or higher than the current log level
  return messageLevelIndex >= currentLevelIndex;
}

// Format the timestamp for logs (YYYY-MM-DD HH:MM:SS.mmm)
function formatTimestamp(): string {
  const now = new Date();
  return now.toISOString().replace('T', ' ').replace('Z', '');
}

// Core logging function
function log(level: string, message: string, ...args: any[]): void {
  if (!shouldLog(level)) return;
  
  const timestamp = formatTimestamp();
  const logMessage = `${timestamp} [${level}] ${message}`;
  
  switch (level) {
    case LOG_LEVELS.ERROR:
      console.error(logMessage, ...args);
      break;
    case LOG_LEVELS.WARN:
      console.warn(logMessage, ...args);
      break;
    case LOG_LEVELS.INFO:
      console.info(logMessage, ...args);
      break;
    case LOG_LEVELS.DEBUG:
    default:
      console.debug(logMessage, ...args);
      break;
  }
}

// Public API
export const logger = {
  debug: (message: string, ...args: any[]) => log(LOG_LEVELS.DEBUG, message, ...args),
  info: (message: string, ...args: any[]) => log(LOG_LEVELS.INFO, message, ...args),
  warn: (message: string, ...args: any[]) => log(LOG_LEVELS.WARN, message, ...args),
  error: (message: string, ...args: any[]) => log(LOG_LEVELS.ERROR, message, ...args),
};

// Export for use in other modules
export default logger;