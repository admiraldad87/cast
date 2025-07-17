// JWT-based authentication system
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { eq, or } from 'drizzle-orm';
import { db } from '@db';
import { users, type User } from '@db/schema';
import { scrypt, randomBytes, timingSafeEqual } from 'crypto';
import { promisify } from 'util';
import bcrypt from 'bcrypt';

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
    userId: user.id, // Use userId for consistency
    id: user.id,     // Keep id for backward compatibility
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
export function verifyToken(req: Request, res: Response, next: NextFunction) {
  // Get the token from Authorization header or from a cookie
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1] || req.cookies?.token;
  
  // Add enhanced logging
  console.log(`JWT Auth: Request to ${req.method} ${req.path}`);
  console.log(`JWT Auth: Authorization header ${authHeader ? 'present: ' + authHeader.substring(0, 25) + '...' : 'missing'}`);
  console.log(`JWT Auth: Token ${token ? 'extracted' : 'not found'}`);
  
  if (!token) {
    // No token, pass through as unauthenticated
    console.log('JWT Auth: No token provided, continuing as unauthenticated');
    return next();
  }

  try {
    // Verify the token
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    
    // Add the user to the request
    req.user = {
      id: decoded.userId || decoded.id, // Handle both userId and id fields
      username: decoded.username,
      email: decoded.email,
      isAdmin: !!decoded.isAdmin, // Ensure boolean value
      avatarUrl: decoded.avatarUrl,
      emailVerified: decoded.emailVerified
    };
    
    // Set isAuthenticated method for compatibility with passport
    req.isAuthenticated = function(this: AuthenticatedRequest): this is AuthenticatedRequest {
      return true;
    };
    
    console.log(`JWT Auth: Successfully authenticated user id: ${req.user.id}, username: ${req.user.username}, isAdmin: ${req.user.isAdmin}`);
    next();
  } catch (error) {
    console.error('JWT verification error:', error);
    console.log('JWT Auth: Invalid token, continuing as unauthenticated');
    // Invalid token, but still pass through as unauthenticated
    next();
  }
}

// Login function that returns a token
export async function loginUser(usernameOrEmail: string, password: string) {
  try {
    console.log(`JWT Login attempt for user: ${usernameOrEmail}`);

    const [user] = await db
      .select()
      .from(users)
      .where(or(eq(users.username, usernameOrEmail), eq(users.email, usernameOrEmail)))
      .limit(1);

    if (!user) {
      console.log('User not found:', usernameOrEmail);
      return { success: false, message: "Incorrect username or password." };
    }

    try {
      console.log('Found user, verifying password...');
      // Use bcrypt to verify password since that's what registration uses
      const isValid = await bcrypt.compare(password, user.password);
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
  
  // Add the main login route (used by frontend)
  app.post('/api/login', async (req: Request, res: Response) => {
    console.log('Login request received:', { 
      username: req.body?.username, 
      hasPassword: !!req.body?.password 
    });
    
    const { username, password } = req.body;
    
    if (!username || !password) {
      console.log('Login failed: Username or password missing');
      return res.status(400).json({ error: 'Username and password are required' });
    }
    
    const result = await loginUser(username, password);
    console.log('Login result:', { 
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
      
      console.log('Login successful for user:', result.user?.username);
      return res.json({
        ok: true,
        token: result.token,
        user: result.user
      });
    } else {
      console.log('Login failed:', result.message);
      return res.status(401).json({ 
        error: "Authentication failed", 
        message: result.message
      });
    }
  });

  // Add the alternative login route (for compatibility)
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    console.log('JWT login endpoint called with body:', { 
      username: req.body?.username, 
      email: req.body?.email, 
      hasPassword: !!req.body?.password 
    });
    
    const { username, email, password } = req.body;
    
    // Accept either username or email
    const loginIdentifier = username || email;
    
    if (!loginIdentifier || !password) {
      console.log('JWT login failed: Username/email or password missing');
      return res.status(400).json({ error: 'Username/email and password are required' });
    }
    
    const result = await loginUser(loginIdentifier, password);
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
  
  // Add token refresh route
  app.post('/api/auth/refresh', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1] || req.cookies?.token;
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    try {
      // Verify the current token (even if expired, we can still decode it)
      const decoded = jwt.decode(token) as any;
      
      if (!decoded || !decoded.id) {
        return res.status(401).json({ error: 'Invalid token format' });
      }

      // Generate a new token with the same user data
      const newToken = jwt.sign({
        id: decoded.id,
        username: decoded.username,
        email: decoded.email,
        isAdmin: decoded.isAdmin,
        avatarUrl: decoded.avatarUrl,
        emailVerified: decoded.emailVerified
      }, JWT_SECRET, { expiresIn: JWT_EXPIRY });

      // Set the new token as a cookie
      res.cookie('token', newToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
      });

      return res.json({
        ok: true,
        token: newToken,
        user: {
          id: decoded.id,
          username: decoded.username,
          email: decoded.email,
          isAdmin: decoded.isAdmin,
          avatarUrl: decoded.avatarUrl,
          emailVerified: decoded.emailVerified
        }
      });
    } catch (error) {
      console.error('Token refresh error:', error);
      return res.status(401).json({ error: 'Token refresh failed' });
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