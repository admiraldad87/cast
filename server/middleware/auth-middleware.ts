import { Request, Response, NextFunction } from 'express';

/**
 * Middleware to check if user is logged in
 */
export function checkIsAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ 
      error: 'Unauthorized', 
      message: 'You must be logged in to access this resource' 
    });
  }
  
  next();
}

/**
 * Middleware to check if user is an admin
 */
export function checkIsAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ 
      error: 'Unauthorized', 
      message: 'You must be logged in to access this resource' 
    });
  }
  
  if (!req.user.isAdmin) {
    return res.status(403).json({ 
      error: 'Forbidden', 
      message: 'Admin access required' 
    });
  }
  
  next();
}

/**
 * Middleware to check if user is a creator
 */
export function checkIsCreator(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ 
      error: 'Unauthorized', 
      message: 'You must be logged in to access this resource' 
    });
  }
  
  // For now, just check if the user is associated with at least one creator
  // This could be expanded to check specific creator permissions
  if (!req.user.isCreator) {
    return res.status(403).json({ 
      error: 'Forbidden', 
      message: 'Creator access required' 
    });
  }
  
  next();
}