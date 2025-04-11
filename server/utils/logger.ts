/**
 * Simple logger utility for the application
 */
export const logger = {
  /**
   * Log info level message
   * @param message Primary log message
   * @param args Additional arguments to log
   */
  info(message: string, ...args: any[]) {
    const timestamp = new Date().toLocaleTimeString();
    console.log(`${timestamp} [info] ${message}`, ...args);
  },

  /**
   * Log warning level message
   * @param message Primary log message
   * @param args Additional arguments to log
   */
  warn(message: string, ...args: any[]) {
    const timestamp = new Date().toLocaleTimeString();
    console.warn(`${timestamp} [warn] ${message}`, ...args);
  },

  /**
   * Log error level message
   * @param message Primary log message
   * @param args Additional arguments to log
   */
  error(message: string, ...args: any[]) {
    const timestamp = new Date().toLocaleTimeString();
    console.error(`${timestamp} [error] ${message}`, ...args);
  },

  /**
   * Log debug level message (only shown in development)
   * @param message Primary log message
   * @param args Additional arguments to log
   */
  debug(message: string, ...args: any[]) {
    if (process.env.NODE_ENV !== 'production') {
      const timestamp = new Date().toLocaleTimeString();
      console.debug(`${timestamp} [debug] ${message}`, ...args);
    }
  }
};