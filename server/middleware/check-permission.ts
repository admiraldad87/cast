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

      if (req.user?.id) {
        // Check individual permissions first
        const [individualPermission] = await db
          .select()
          .from(permissions)
          .leftJoin(
            userPermissions,
            and(
              eq(userPermissions.permissionId, permissions.id),
              eq(userPermissions.userId, req.user.id)
            )
          )
          .where(
            and(
              eq(permissions.type, type),
              resourceType ? eq(permissions.resourceType, resourceType) : undefined,
              resourceId ? eq(permissions.resourceId, resourceId) : undefined
            )
          )
          .limit(1);

        if (individualPermission?.granted) {
          return next();
        }
      }

      // Fall back to role-based permissions
      const userRole = req.user?.isAdmin ? 'admin' : 
                      req.user?.role === 'guest' ? 'guest' :
                      req.user ? 'user' : 'guest';

      // Build permission query
      const whereConditions = [eq(permissions.type, type)];

      if (resourceType) {
        whereConditions.push(eq(permissions.resourceType, resourceType));
      }

      if (resourceId) {
        whereConditions.push(eq(permissions.resourceId, resourceId));
      }

      // Find matching permission
      const [permission] = await db
        .select()
        .from(permissions)
        .where(and(...whereConditions))
        .limit(1);

      if (!permission) {
        return res.status(403).json({ 
          error: 'Access denied', 
          message: 'No permission configuration found for this resource' 
        });
      }

      console.log('Permission check:', {
        permissionName,
        permission,
        isAdmin: userRole === 'admin',
        userAccess: permission.userAccess
      });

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

      next();
    } catch (error) {
      console.error('Permission check error:', error);
      res.status(500).json({ error: 'Internal server error checking permissions' });
    }
  };
}