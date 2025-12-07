import { Request, Response, NextFunction } from "express";

function isUserAuthenticated(req: Request): req is Request & { user: Express.User } {
  return Boolean(req.isAuthenticated?.() && req.user && req.user.id && req.user.id !== -1);
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (isUserAuthenticated(req)) {
    return next();
  }

  return res.status(401).json({
    error: "Authentication Required",
    message: "Sign in to access this resource"
  });
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (isUserAuthenticated(req) && req.user.isAdmin) {
    return next();
  }

  return res.status(403).json({
    error: "Admin Access Required",
    message: "You do not have permission to access this resource"
  });
}
