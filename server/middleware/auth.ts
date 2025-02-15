import { Request, Response, NextFunction } from 'express';
import { db } from '../db';
import { permissions } from '../../db/schema';
import { eq } from 'drizzle-orm';

declare global {
  namespace Express {
    interface User {
      id: number;
      isAdmin: boolean;
    }
  }
}

export function checkPermission(featureName: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // For now, we'll just check admin status
      if (!req.user) {
        console.log('No user found in request');
        return res.status(401).json({ error: 'Authentication required' });
      }

      if (req.user.isAdmin) {
        console.log('Admin access granted for feature:', featureName);
        return next();
      }

      // Get permission record for this feature
      const [permission] = await db
        .select()
        .from(permissions)
        .where(eq(permissions.name, featureName));

      if (!permission) {
        console.log('No permission found for feature:', featureName);
        return res.status(403).json({ error: 'Permission not found' });
      }

      // Check user access level
      if (permission.userAccess) {
        return next();
      }

      console.log('Access denied for feature:', featureName);
      return res.status(403).json({ error: 'Insufficient permissions' });
    } catch (error) {
      console.error('Error checking permissions:', error);
      return res.status(500).json({ error: 'Error checking permissions' });
    }
  };
}