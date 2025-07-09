import { Request, Response, NextFunction } from 'express';
import { db } from '../db-fixed';
import { redirects } from '../../shared/schema-redirects';
import { eq, sql } from 'drizzle-orm';

/**
 * Middleware to handle 301 redirects before route processing
 * Checks if the current path has a redirect configured and redirects accordingly
 */
export const redirectMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestPath = req.path;

    // Skip redirect checking for API routes, static assets, and admin paths
    if (requestPath.startsWith('/api/') || 
        requestPath.startsWith('/public/') || 
        requestPath.startsWith('/assets/') ||
        requestPath.startsWith('/@vite/') ||
        requestPath.startsWith('/src/') ||
        requestPath.includes('.')) {
      return next();
    }

    // Prevent redirect loops by checking if we've already processed a redirect in this request
    if (req.headers['x-redirect-processed']) {
      return next();
    }

    // Check for active redirects for this path
    const redirect = await db.select()
      .from(redirects)
      .where(eq(redirects.fromPath, requestPath))
      .where(eq(redirects.isActive, true))
      .limit(1);

    if (redirect.length > 0) {
      const redirectRule = redirect[0];
      
      // Prevent self-redirects (from and to are the same)
      if (redirectRule.fromPath === redirectRule.toPath) {
        console.warn(`⚠️ Self-redirect detected and skipped: ${redirectRule.fromPath} → ${redirectRule.toPath}`);
        return next();
      }

      // Mark this request as having been processed for redirects
      req.headers['x-redirect-processed'] = 'true';
      
      // Increment click count
      await db.update(redirects)
        .set({ 
          clickCount: sql`${redirects.clickCount} + 1`,
          updatedAt: new Date()
        })
        .where(eq(redirects.id, redirectRule.id));

      // Perform the redirect
      console.log(`🔄 Redirecting ${requestPath} → ${redirectRule.toPath} (${redirectRule.statusCode})`);
      
      return res.redirect(redirectRule.statusCode, redirectRule.toPath);
    }

    // No redirect found, continue to next middleware
    next();
  } catch (error) {
    console.error('Error in redirect middleware:', error);
    // Don't let redirect errors break the application
    next();
  }
};