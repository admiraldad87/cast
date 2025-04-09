import { Request, Response, NextFunction } from 'express';
import { db } from '../db';
import { permissions } from '@db/schema';
import { and, eq, sql } from 'drizzle-orm';

/**
 * Middleware to check if a request has permission to access a resource
 * Strictly enforces permissions based on the permission matrix in the database
 * 
 * @param type The permission type (page, feature, resource)
 * @param resourceName The name of the resource or feature to check permission for
 * @param resourceId Optional resource ID for instance-specific permissions
 */
export function checkPermission(type: string, resourceName?: string, resourceId?: number) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      console.log(`Checking permission for ${req.method} ${req.path}: ${type}${resourceName ? `, resource: ${resourceName}` : ''}${resourceId ? `, ID: ${resourceId}` : ''}`);
      console.log(`Permission check - Auth headers: ${req.headers.authorization ? 'present' : 'missing'}`);
      console.log(`Permission check - User authenticated: ${req.isAuthenticated()}`);
      console.log(`Permission check - User object present: ${!!req.user}`);
      
      if (req.user) {
        console.log(`Permission check - User ID: ${req.user.id}, Username: ${req.user.username}, isAdmin: ${!!req.user.isAdmin}`);
      }
      
      // Determine user role - this is crucial for permission checks
      const userRole = !req.user || req.user.id === -1 ? 'guest' : 
                       req.user.isAdmin ? 'admin' : 
                       (req.user as any).isCreator ? 'creator' : 'user';
      
      console.log(`User role determined as: ${userRole}`);

      // Query the database to get permission settings
      const permissionQuery = await db
        .select()
        .from(permissions)
        .where(
          and(
            eq(permissions.type, type),
            resourceName ? eq(permissions.name, resourceName) : sql`1=1`,
            resourceId ? eq(permissions.resourceId, resourceId) : sql`1=1`
          )
        )
        .limit(1);

      // If no permission record found, deny access by default
      if (permissionQuery.length === 0) {
        console.log(`Permission not found: ${type}${resourceName ? `, ${resourceName}` : ''}`);
        return res.status(403).json({ 
          error: 'Permission denied',
          message: 'You do not have permission to access this resource'
        });
      }

      const permission = permissionQuery[0];
      
      // Check if user has permission based on their role
      let hasPermission = false;
      
      switch (userRole) {
        case 'admin':
          hasPermission = permission.adminAccess;
          break;
        case 'creator':
          hasPermission = permission.creatorAccess;
          break;
        case 'user':
          hasPermission = permission.userAccess;
          break;
        case 'guest':
          hasPermission = permission.guestAccess;
          break;
        default:
          hasPermission = false;
      }
      
      console.log(`Permission check result: ${hasPermission ? 'granted' : 'denied'} for ${userRole}`);
      
      if (hasPermission) {
        return next();
      } else {
        return res.status(403).json({ 
          error: 'Permission denied',
          message: 'You do not have permission to access this resource'
        });
      }
    } catch (error) {
      console.error('Permission check error:', error);
      res.status(500).json({ error: 'Internal server error checking permissions' });
    }
  };
}