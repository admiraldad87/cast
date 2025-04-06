/**
 * This is a simple entry point file that will be used for deployment.
 * It allows us to export the server start function in a format compatible
 * with both ESM and CommonJS.
 */
import { startServer } from './index';

// Re-export the startServer function
export { startServer };

// Default export for CommonJS compatibility
export default { startServer };