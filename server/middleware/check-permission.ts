import { Request, Response, NextFunction } from 'express';
import { db } from '../db';
import { permissions } from '@db/schema';
import { and, eq, sql } from 'drizzle-orm';
import { AchievementService } from '../achievements';

export function checkPermission(type: string, resourceType?: string, resourceId?: number) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Admin bypass - always allow access for admins
      if (req.user?.isAdmin) {
        return next();
      }

      if (req.user?.id) {
        try {
          // Check individual permissions first
          const result = await db.execute(sql`
            SELECT p.*, up.granted 
            FROM permissions p
            LEFT JOIN user_permissions up ON 
              up.permission_id = p.id AND 
              up.user_id = ${req.user.id}
            WHERE 
              p.type = ${type}
              ${resourceType ? sql` AND p.resource_type = ${resourceType}` : sql``}
              ${resourceId ? sql` AND p.resource_id = ${resourceId}` : sql``}
            LIMIT 1
          `);
          
          const individualPermission = result.rows?.[0];
          
          // If user has been explicitly granted this permission
          if (individualPermission && individualPermission.granted === true) {
            return next();
          }
        } catch (err) {
          console.error("Error checking individual permissions:", err);
          // Continue to role-based check if individual check fails
        }
      }

      // Fall back to role-based permissions
      // Look for role property from the API, or determine based on user properties
      const userRole = !req.user ? 'guest' : 
                      req.user.isAdmin ? 'admin' : 
                      (req.user as any).role === 'guest' ? 'guest' : 'user';

      // Use raw SQL for the permission query to avoid type issues
      const permissionResult = await db.execute(sql`
        SELECT * FROM permissions
        WHERE type = ${type}
        ${resourceType ? sql` AND resource_type = ${resourceType}` : sql``}
        ${resourceId ? sql` AND resource_id = ${resourceId}` : sql``}
        LIMIT 1
      `);
      
      const permission = permissionResult.rows?.[0];

      if (!permission) {
        return res.status(403).json({ 
          error: 'Access denied', 
          message: 'No permission configuration found for this resource' 
        });
      }

      // Check if user has access based on their role
      const hasAccess = userRole === 'admin' ? permission.adminAccess :
                       userRole === 'user' ? permission.userAccess :
                       permission.guestAccess;

      if (!hasAccess) {
        return res.status(403).json({ 
          error: 'Access denied', 
          message: 'You do not have permission to access this resource' 
        });
      }
      
      // If the user is authenticated, track this permission usage for achievements
      if (req.user?.id && req.user.id > 0) {
        // Extract resource info for metadata
        const resourceData: Record<string, any> = {};
        if (resourceType) resourceData.resourceType = resourceType;
        if (resourceId) resourceData.resourceId = resourceId;
        if (req.method) resourceData.method = req.method;
        if (req.originalUrl) resourceData.url = req.originalUrl;
        
        // Use try/catch to prevent tracking errors from breaking the flow
        try {
          // Don't await - we want this to run in the background
          AchievementService.trackPermissionUsage(
            req.user.id,
            permission.name,
            resourceData
          ).catch(err => {
            console.error('Background achievement tracking error:', err);
          });
        } catch (trackingError) {
          console.error('Failed to track permission usage for achievements:', trackingError);
          // Don't block the request if tracking fails
        }
      }

      next();
    } catch (error) {
      console.error('Permission check error:', error);
      res.status(500).json({ error: 'Internal server error checking permissions' });
    }
  };
}