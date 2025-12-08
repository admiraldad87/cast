import { Request, Response, NextFunction } from "express";
import { requireAuth as sessionRequireAuth } from "./middleware/session-auth";

export function verifyToken(req: Request, res: Response, next: NextFunction) {
  return sessionRequireAuth(req, res, next);
}

export const requireAuth = sessionRequireAuth;

export function generateToken(): never {
  throw new Error("JWT authentication has been removed. Use session-based authentication instead.");
}

export async function loginUser(): Promise<never> {
  throw new Error("JWT authentication has been removed. Use session-based authentication instead.");
}

export function setupJwtCompatibility(_req: Request, _res: Response, next: NextFunction) {
  next();
}

export function setupJwtAuth() {
  console.warn("setupJwtAuth is deprecated and no longer needed.");
}
