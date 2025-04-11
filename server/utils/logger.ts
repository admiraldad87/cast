/**
 * Simple logger utility for the application
 */
export const logger = {
  /**
   * Log info level message
   * @param message Primary log message
   * @param args Additional arguments to log
   */
  info: (message: string, ...args: any[]) => {
    console.log(`[INFO] ${new Date().toISOString()}: ${message}`, ...args);
  },
  
  /**
   * Log warning level message
   * @param message Primary log message
   * @param args Additional arguments to log
   */
  warn: (message: string, ...args: any[]) => {
    console.warn(`[WARN] ${new Date().toISOString()}: ${message}`, ...args);
  },
  
  /**
   * Log error level message
   * @param message Primary log message
   * @param args Additional arguments to log
   */
  error: (message: string, ...args: any[]) => {
    console.error(`[ERROR] ${new Date().toISOString()}: ${message}`, ...args);
  },
  
  /**
   * Log debug level message (only shown in development)
   * @param message Primary log message
   * @param args Additional arguments to log
   */
  debug: (message: string, ...args: any[]) => {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(`[DEBUG] ${new Date().toISOString()}: ${message}`, ...args);
    }
  }
};