import { Request, Response, NextFunction } from 'express';
import { db } from '../../db';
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

    // Check for active redirects for this path using raw SQL for debugging
    const result = await db.execute(sql`
      SELECT * FROM redirects 
      WHERE from_path = ${requestPath} 
      AND is_active = true 
      LIMIT 1
    `);
    
    console.log(`🔍 Redirect check for ${requestPath}: Found ${result.rows.length} rules`);
    
    // Debug: Show what we actually found
    if (result.rows.length > 0) {
      const row = result.rows[0];
      console.log(`🔍 Query found rule: ${row.from_path} → ${row.to_path}`);
    }

    if (result.rows.length > 0) {
      const redirectRule = result.rows[0];
      
      console.log(`📋 Found redirect rule: ${redirectRule.from_path} → ${redirectRule.to_path} (${redirectRule.status_code})`);
      
      // Prevent self-redirects (from and to are the same)
      if (redirectRule.from_path === redirectRule.to_path) {
        console.warn(`⚠️ Self-redirect detected and skipped: ${redirectRule.from_path} → ${redirectRule.to_path}`);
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
      console.log(`🔄 Redirecting ${requestPath} → ${redirectRule.to_path} (${redirectRule.status_code})`);
      
      return res.redirect(redirectRule.status_code, redirectRule.to_path);
    }

    // No redirect found, continue to next middleware
    next();
  } catch (error: any) {
    if (error && (error as any).code === '42P01') {
      console.warn('Redirects table not found; skipping redirect check for this request.');
      return next();
    }
    console.error('Error in redirect middleware:', error);
    // Don't let redirect errors break the application
    next();
  }
};