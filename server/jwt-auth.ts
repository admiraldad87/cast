// JWT-based authentication system
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '@db';
import { users, type User } from '@db/schema';
import { scrypt, randomBytes, timingSafeEqual } from 'crypto';
import { promisify } from 'util';

// Type for authenticated request
interface AuthenticatedRequest extends Request {
  user: Express.User;
  isAuthenticated(): this is AuthenticatedRequest;
}

const scryptAsync = promisify(scrypt);

// Get the secret from environment or generate a stable one
const JWT_SECRET = process.env.JWT_SECRET || process.env.REPL_ID || 'fishing-app-jwt-secret';
const JWT_EXPIRY = '24h'; // Token valid for 24 hours

// Simplified crypto implementation with detailed logging
export const crypto = {
  hash: async (password: string) => {
    const salt = randomBytes(16).toString('hex');
    const key = (await scryptAsync(password, salt, 32)) as Buffer;
    const hashedPassword = `${key.toString('hex')}.${salt}`;
    return hashedPassword;
  },

  verify: async (password: string, storedHash: string) => {
    console.log('Verifying password with JWT auth:', { 
      password,
      storedHash
    });

    const [storedKey, salt] = storedHash.split('.');
    if (!storedKey || !salt) {
      console.log('Invalid hash format');
      return false;
    }

    const keyBuffer = (await scryptAsync(password, salt, 32)) as Buffer;
    const keyHex = keyBuffer.toString('hex');

    console.log('Verification comparison:', {
      storedKey,
      generatedKey: keyHex,
      match: storedKey === keyHex
    });

    return storedKey === keyHex;
  }
};

// Token generation function
export function generateToken(user: any) {
  // Create a sanitized user object (without password)
  const tokenUser = {
    id: user.id,
    username: user.username,
    email: user.email,
    isAdmin: user.isAdmin || false,
    avatarUrl: user.avatarUrl,
    emailVerified: user.emailVerified
  };

  // Sign and return the token
  return jwt.sign(tokenUser, JWT_SECRET, { expiresIn: JWT_EXPIRY });
}

// Token verification middleware
export const verifyToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  console.log('🔐 JWT Auth: Request to', req.method, req.path);
  console.log('🔐 JWT Auth: Headers:', Object.keys(req.headers));

  let token = null;

  // First try to get token from Authorization header
  if (authHeader) {
    console.log('🔐 JWT Auth: Authorization header present:', authHeader.substring(0, 20) + '...');
    token = authHeader.split(' ')[1];
    if (!token) {
      console.log('❌ JWT Auth: Token missing from authorization header');
      console.log('🔍 Auth header format:', authHeader);
    }
  }

  // If no token from header, try to get it from cookies
  if (!token && req.headers.cookie) {
    console.log('🔐 JWT Auth: No Authorization header, checking cookies');
    const cookies = req.headers.cookie.split(';').reduce((acc: any, cookie: string) => {
      const [key, value] = cookie.trim().split('=');
      acc[key] = value;
      return acc;
    }, {});
    
    token = cookies.token;
    if (token) {
      console.log('🔐 JWT Auth: Token found in cookie');
    }
  }

  if (!token) {
    console.log('❌ JWT Auth: No token found in Authorization header or cookies');
    console.log('🔍 Available headers:', req.headers);
    return res.status(401).json({ error: 'No token provided', availableHeaders: Object.keys(req.headers) });
  }

  try {
    console.log('🔐 JWT Auth: Token extracted, length:', token.length);
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    req.user = decoded;
    console.log(`✅ JWT Auth: Successfully authenticated user id: ${decoded.id}, username: ${decoded.username}, isAdmin: ${decoded.isAdmin}`);
    console.log('🔐 JWT Auth: Token payload:', { 
      id: decoded.id, 
      username: decoded.username, 
      isAdmin: decoded.isAdmin,
      iat: decoded.iat,
      exp: decoded.exp 
    });
    next();
  } catch (error) {
    console.log('❌ JWT Auth: Token verification failed:', error.message);
    console.log('🔍 JWT Error details:', {
      name: error.name,
      message: error.message,
      tokenLength: token?.length,
      secretLength: JWT_SECRET?.length
    });
    return res.status(401).json({ 
      error: 'Invalid token',
      errorType: error.name,
      errorMessage: error.message,
      tokenProvided: !!token
    });
  }
};

// Login function that returns a token
export async function loginUser(username: string, password: string) {
  try {
    console.log(`JWT Login attempt for user: ${username}`);

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.username, username))
      .limit(1);

    if (!user) {
      console.log('User not found:', username);
      return { success: false, message: "Incorrect username or password." };
    }

    try {
      console.log('Found user, verifying password...');
      const isValid = await crypto.verify(password, user.password);
      console.log('Password verification result:', isValid);

      if (!isValid) {
        return { success: false, message: "Incorrect username or password." };
      }

      // Check if email is verified - only if user exists and password is valid
      if (!user.emailVerified) {
        return { success: false, message: "Please verify your email before logging in." };
      }

      // Generate a token
      const token = generateToken(user);

      return { 
        success: true, 
        token, 
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          isAdmin: user.isAdmin || false,
          avatarUrl: user.avatarUrl,
          emailVerified: user.emailVerified
        }
      };
    } catch (verifyError) {
      console.error('Password verification error:', verifyError);
      return { success: false, message: "Authentication error" };
    }
  } catch (err) {
    console.error("Authentication error:", err);
    return { success: false, message: "Server error during authentication" };
  }
}

// Helper methods for passport compatibility 
export function setupJwtCompatibility(req: Request, res: Response, next: NextFunction) {
  // If req.user is not set by the verifyToken middleware, 
  // add a guest user for compatibility
  if (!req.user) {
    req.user = {
      id: -1,
      username: 'guest',
      email: '',
      isAdmin: false,
      emailVerified: false
    } as Express.User;

    // Add passport compatibility methods
    req.isAuthenticated = function(this: AuthenticatedRequest): this is AuthenticatedRequest {
      return false;
    };

    // Simplified login that matches passport's interface but with simpler implementation
    req.login = function(user: any, callback: (err?: any) => void) {
      req.user = user;
      callback();
    };

    // Simplified logout that matches passport's interface
    req.logout = function(callback: (err?: any) => void) {
      req.user = {
        id: -1,
        username: 'guest',
        email: '',
        isAdmin: false,
        emailVerified: false
      } as Express.User;
      callback();
    };
  }

  next();
}

// Setup JWT authentication in Express
export function setupJwtAuth(app: any) {
  // Add the JWT middleware before routes
  app.use(verifyToken);
  app.use(setupJwtCompatibility);

  // Add the login route
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    console.log('JWT login endpoint called with body:', { 
      username: req.body?.username, 
      hasPassword: !!req.body?.password 
    });

    const { username, password } = req.body;

    if (!username || !password) {
      console.log('JWT login failed: Username or password missing');
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const result = await loginUser(username, password);
    console.log('JWT login result:', { 
      success: result.success, 
      hasToken: !!result.token, 
      message: result.message 
    });

    if (result.success) {
      // Set the token as a cookie too, for environments where that works better
      res.cookie('token', result.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
      });

      console.log('JWT login successful, sending token and user data');
      return res.json({
        ok: true,
        token: result.token,
        user: result.user
      });
    } else {
      console.log('JWT login failed:', result.message);
      return res.status(401).json({ 
        error: "Authentication failed", 
        message: result.message
      });
    }
  });

  // Add the logout route
  app.post('/api/auth/logout', (req: Request, res: Response) => {
    res.clearCookie('token');
    return res.json({ ok: true });
  });

  // Add a route to check the current token
  app.get('/api/auth/status', (req: Request, res: Response) => {
    const isProduction = process.env.NODE_ENV === 'production';
    const googleConfigured = process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET;
    const tiktokConfigured = process.env.TIKTOK_CLIENT_ID && process.env.TIKTOK_CLIENT_SECRET && process.env.TIKTOK_CALLBACK_URL;
    const facebookConfigured = process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET;

    // Google auth is only enabled in production to ensure stable callback URLs
    const googleEnabled = isProduction && !!googleConfigured;

    return res.json({
      authenticated: req.isAuthenticated(),
      user: req.isAuthenticated() ? req.user : null,
      services: {
        google: {
          configured: !!googleConfigured,
          enabled: googleEnabled,
          loginUrl: '/auth/google'
        },
        facebook: {
          configured: !!facebookConfigured,
          enabled: !!facebookConfigured,
          loginUrl: '/auth/facebook'
        },
        tiktok: {
          configured: !!tiktokConfigured,
          enabled: !!tiktokConfigured,
          loginUrl: '/api/auth/tiktok'
        }
      },
      version: '1.0.0'
    });
  });

  // Auth routes are now imported and mounted in server/routes.ts
  // The import statement previously here has been moved to server/routes.ts
}

// Middleware to check authentication for protected routes
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  console.log(`requireAuth: Request to ${req.method} ${req.path}`);
  console.log(`requireAuth: isAuthenticated: ${req.isAuthenticated()}`);
  console.log(`requireAuth: user present: ${!!req.user}`);
  if (req.user) {
    console.log(`requireAuth: user id: ${req.user.id}, username: ${req.user.username}`);
  }

  if (req.isAuthenticated()) {
    console.log(`requireAuth: Authentication successful for ${req.path}`);
    return next();
  }

  console.log(`requireAuth: Authentication failed for ${req.path}`);
  return res.status(401).json({ 
    error: "Authentication Required", 
    message: "You must be logged in to access this resource" 
  });
}

// Export types for TypeScript
declare global {
  namespace Express {
    // User interface for typing
    interface User {
      id: number;
      username: string;
      email?: string;
      isAdmin?: boolean;
      avatarUrl?: string;
      emailVerified?: boolean;
      [key: string]: any;
    }

    // Additional type for login options
    interface LogInOptions {
      [key: string]: any;
    }

    // Additional type for logout options
    interface LogOutOptions {
      [key: string]: any;
    }

    // Extended Request interface
    interface Request {
      user?: User;
      isAuthenticated(): boolean;
      login(user: User, done: (err: any) => void): void;
      login(user: User, options: LogInOptions, done: (err: any) => void): void;
      login(user: any, callback: (err?: any) => void): void;
      logout(options: LogOutOptions, done: (err: any) => void): void;
      logout(done: (err: any) => void): void;
      logout(callback: (err?: any) => void): void;
    }
  }
}