/**
 * Facebook URL Debug Routes
 * 
 * This file configures special routes for debugging Facebook OAuth URL issues
 * and encrypted query string handling.
 */

import { Express } from 'express';
import { setupFacebookUrlDebug } from '../auth/facebook-debug-url';

export function setupFacebookUrlDebugRoutes(app: Express) {
  // Set up the URL debugging tools from the auth module
  setupFacebookUrlDebug(app);
}