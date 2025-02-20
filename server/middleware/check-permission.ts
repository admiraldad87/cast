import { Request, Response, NextFunction } from 'express';
import { db } from '../db';
import { permissions } from '@db/schema';
import { and, eq } from 'drizzle-orm';

export function checkPermission(type: string, resourceType?: string, resourceId?: number) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Admin bypass - always allow access for admins
      if (req.user?.isAdmin) {
        return next();
      }

      // Find matching permission
      const [permission] = await db
        .select()
        .from(permissions)
        .where(
          and(
            eq(permissions.name, type),
            resourceType ? eq(permissions.resourceType, resourceType) : undefined,
            resourceId ? eq(permissions.resourceId, resourceId) : undefined
          )
        )
        .limit(1);

      if (!permission) {
        return res.status(403).json({ 
          error: 'Access denied', 
          message: 'No permission configuration found for this resource' 
        });
      }

      // Determine user role and access
      let hasAccess = false;
      
      if (!req.user) {
        // Guest access
        hasAccess = permission.guestAccess;
      } else if (req.user.isAdmin) {
        // Admin access
        hasAccess = permission.adminAccess;
      } else if (req.user.isCreator) {
        // Creator access
        hasAccess = permission.creatorAccess;
      } else {
        // Regular user access
        hasAccess = permission.userAccess;
      }

      if (!hasAccess) {
        return res.status(403).json({ 
          error: 'Access denied', 
          message: 'You do not have permission to access this resource' 
        });
      }

      next();
    } catch (error) {
      console.error('Permission check error:', error);
      res.status(500).json({ error: 'Internal server error checking permissions' });
    }
  };
}