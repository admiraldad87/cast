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

      // Determine user role
      const userRole = req.user?.isAdmin ? 'admin' : 
                      req.user?.isCreator ? 'creator' :
                      req.user ? 'user' : 'guest';

      // Check if user has access based on their role
      const hasAccess = userRole === 'admin' ? permission.adminAccess :
                       userRole === 'creator' ? permission.creatorAccess :
                       userRole === 'user' ? permission.userAccess :
                       permission.guestAccess;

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