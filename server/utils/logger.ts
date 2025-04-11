/**
 * Logger utility for standardized logging across the application
 * Provides consistent timestamp formatting and log levels
 */

// Define log level type
type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/**
 * Format the current timestamp for logging
 * @returns Formatted timestamp string
 */
function getTimestamp(): string {
  const now = new Date();
  return now.toLocaleTimeString('en-US', { 
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

/**
 * Format log message with timestamp
 * @param level Log level
 * @param message Main message to log
 * @param args Additional arguments to log
 * @returns Formatted log string
 */
function formatLog(level: LogLevel, message: any, ...args: any[]): string {
  const timestamp = getTimestamp();
  const prefix = `${timestamp} [${level.toUpperCase()}]`;
  
  // Handle objects in message to improve readability
  const formattedMessage = typeof message === 'object' 
    ? JSON.stringify(message) 
    : message;
  
  return `${prefix} ${formattedMessage}`;
}

/**
 * Logger object with methods for different log levels
 */
export const logger = {
  /**
   * Log debug level message
   * Only shown in development mode
   */
  debug(message: any, ...args: any[]): void {
    if (process.env.NODE_ENV !== 'production') {
      console.log(formatLog('debug', message, ...args), ...args);
    }
  },
  
  /**
   * Log info level message
   */
  info(message: any, ...args: any[]): void {
    console.log(formatLog('info', message, ...args), ...args);
  },
  
  /**
   * Log warning level message
   */
  warn(message: any, ...args: any[]): void {
    console.warn(formatLog('warn', message, ...args), ...args);
  },
  
  /**
   * Log error level message
   */
  error(message: any, ...args: any[]): void {
    console.error(formatLog('error', message, ...args), ...args);
  }
};