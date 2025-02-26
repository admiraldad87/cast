import { Request, Response, NextFunction } from 'express';
import { db } from '../db';
import { permissions } from '@db/schema';
import { and, eq, sql } from 'drizzle-orm';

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