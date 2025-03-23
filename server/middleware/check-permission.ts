import { Request, Response, NextFunction } from 'express';
import { db } from '../db';
import { permissions } from '@db/schema';
import { and, eq, sql } from 'drizzle-orm';

/**
 * Middleware to check if a request has permission to access a resource
 * Strictly enforces permissions based on the permission matrix in the database
 * 
 * @param type The permission type (page, feature, resource)
 * @param resourceType Optional resource type for more specific permissions
 * @param resourceId Optional resource ID for instance-specific permissions
 */
export function checkPermission(type: string, resourceType?: string, resourceId?: number) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      console.log(`Checking permission: ${type}${resourceType ? `, resource: ${resourceType}` : ''}${resourceId ? `, ID: ${resourceId}` : ''}`);
      
      // Determine user role - this is crucial for permission checks
      const userRole = !req.user || req.user.id === -1 ? 'guest' : 
                       req.user.isAdmin ? 'admin' : 
                       (req.user as any).isCreator ? 'creator' : 'user';
      
      console.log(`User role determined as: ${userRole}`);

      // First check for the specified permission in the database
      const permissionResult = await db.execute(sql`
        SELECT * FROM permissions
        WHERE type = ${type}
        ${resourceType ? sql` AND resource_type = ${resourceType}` : sql``}
        ${resourceId ? sql` AND resource_id = ${resourceId}` : sql``}
        LIMIT 1
      `);
      
      const permission = permissionResult.rows?.[0];

      if (!permission) {
        console.log(`No permission found for: ${type}`);
        return res.status(403).json({ 
          error: 'Access denied', 
          message: 'No permission configuration found for this resource' 
        });
      }

      // Admin bypass - always allow access for admins if adminAccess is true
      if (userRole === 'admin' && permission.adminAccess) {
        console.log('Admin access granted');
        return next();
      }

      // For authenticated users (not guests), check individual permissions first
      if (req.user?.id && req.user.id !== -1) {
        try {
          // Check if user has a specific individual permission override
          const result = await db.execute(sql`
            SELECT p.*, up.granted 
            FROM permissions p
            LEFT JOIN user_permissions up ON 
              up.permission_id = p.id AND 
              up.user_id = ${req.user.id}
            WHERE 
              p.id = ${permission.id}
            LIMIT 1
          `);
          
          const individualPermission = result.rows?.[0];
          
          // If user has been explicitly granted this permission
          if (individualPermission && individualPermission.granted === true) {
            console.log('Individual permission granted');
            return next();
          }
          
          // If user has been explicitly denied this permission
          if (individualPermission && individualPermission.granted === false) {
            console.log('Individual permission explicitly denied');
            return res.status(403).json({ 
              error: 'Access denied', 
              message: 'Your account does not have permission to access this resource' 
            });
          }
        } catch (err) {
          console.error("Error checking individual permissions:", err);
          // Continue to role-based check if individual check fails
        }
      }

      // Check role-based access from the permission matrix
      let hasAccess = false;
      if (userRole === 'creator') {
        hasAccess = permission.creatorAccess;
      } else if (userRole === 'user') {
        hasAccess = permission.userAccess;
      } else if (userRole === 'guest') {
        hasAccess = permission.guestAccess;
      }
      
      console.log(`Role-based access for ${userRole}: ${hasAccess ? 'granted' : 'denied'}`);

      if (!hasAccess) {
        return res.status(403).json({ 
          error: 'Access denied', 
          message: userRole === 'guest' 
            ? 'Please log in to access this feature' 
            : 'You do not have permission to access this resource' 
        });
      }

      // All checks passed, grant access
      next();
    } catch (error) {
      console.error('Permission check error:', error);
      res.status(500).json({ error: 'Internal server error checking permissions' });
    }
  };
}