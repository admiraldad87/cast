import { Express } from 'express';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { db } from '../db';
import { users } from '../../shared/schema';
import { eq } from 'drizzle-orm';
import { randomBytes } from 'crypto';
import * as bcrypt from 'bcrypt';

// Simple crypto helpers
const crypto = {
  async hash(password: string): Promise<string> {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
  },
  async compare(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
};

export function setupGoogleAuth(app: Express): boolean {
  // Check if environment variables for Google OAuth are available
  const isProduction = process.env.NODE_ENV === 'production';
  const clientIdExists = !!process.env.GOOGLE_CLIENT_ID;
  const clientSecretExists = !!process.env.GOOGLE_CLIENT_SECRET;
  
  // Log environment variables (but not the actual values)
  console.log('Google authentication environment check:', {
    environment: process.env.NODE_ENV,
    isProduction,
    clientIdExists,
    clientSecretExists
  });
  
  // Skip setup if required environment variables are not available
  if (!clientIdExists || !clientSecretExists) {
    console.log('Missing Google OAuth environment variables, skipping Google auth setup');
    return false;
  }
  
  // Determine which environment we're setting up Google auth for
  if (isProduction) {
    console.log('Setting up Google authentication for production environment');
  } else {
    console.log('Setting up Google authentication for development environment');
  }
  
  // Determine callback URL based on environment
  let callbackURL = '/auth/google/callback';
  if (isProduction) {
    // For production, use absolute URL
    // This is the URL that Google will redirect to after authentication
    callbackURL = `https://ourcasts.com${callbackURL}`;
  }
  
  console.log('Using callback URL for Google auth:', callbackURL);
  console.log('This URL must be registered in Google Cloud Console as an authorized redirect URI');
  
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID!,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    callbackURL,
    scope: ['profile', 'email'],
    // Force Google to always show the account selection screen
    // This is critical for allowing users to select different accounts
    prompt: 'select_account',
    accessType: 'online',
    passReqToCallback: true, // Allows us to log additional request info
  }, async (req: any, accessToken: any, refreshToken: any, profile: any, done: any) => {
    // Log additional request information for debugging
    console.log('Google Strategy callback triggered from IP:', req.ip);
    console.log('User Agent:', req.headers['user-agent']);
    try {
      console.log('Google authentication successful, profile:', profile);
      
      try {
        // Try to find user by Google ID first
        const existingUsers = await db
          .select()
          .from(users)
          .where(eq(users.googleId, profile.id))
          .limit(1);
          
        if (existingUsers && existingUsers.length > 0) {
          const existingUser = existingUsers[0];
          console.log('Found existing user by Google ID:', existingUser.id);
          
          // Return the user
          return done(null, {
            id: existingUser.id,
            username: existingUser.username,
            email: existingUser.email,
            isAdmin: existingUser.isAdmin || false
          });
        }
        
        // If no user found by Google ID, check by email
        if (profile.emails && profile.emails[0]?.value) {
          const emailUsers = await db
            .select()
            .from(users)
            .where(eq(users.email, profile.emails[0].value))
            .limit(1);
            
          if (emailUsers && emailUsers.length > 0) {
            const existingUser = emailUsers[0];
            console.log('Found existing user by email:', existingUser.id);
            
            // Update user with Google info using raw SQL 
            const updateResult = await db.execute(
              `UPDATE users SET 
                google_id = $1,
                google_profile_url = $2,
                email_verified = true
               WHERE id = $3 RETURNING *`,
              [profile.id, profile._json.picture, existingUser.id]
            );
            
            if (updateResult.rows && updateResult.rows.length > 0) {
              const updatedUser = updateResult.rows[0];
              return done(null, {
                id: updatedUser.id,
                username: updatedUser.username,
                email: updatedUser.email,
                isAdmin: updatedUser.is_admin || false
              });
            }
            
            // If update failed, still return the original user
            return done(null, {
              id: existingUser.id,
              username: existingUser.username,
              email: existingUser.email,
              isAdmin: existingUser.isAdmin || false
            });
          }
        }
        
        // Create new user if not found
        // Generate a unique username
        let username = '';
        if (profile.emails && profile.emails[0]?.value) {
          username = profile.emails[0].value.split('@')[0];
        } else if (profile.displayName) {
          username = profile.displayName.replace(/\s+/g, '');
        } else {
          username = 'user_' + Date.now();
        }
        
        // Add a random suffix to ensure uniqueness
        username = `${username}_g${profile.id.substring(0, 6)}`;
        
        // Generate a random password
        const password = await crypto.hash(randomBytes(16).toString('hex'));
        
        // Create user with raw SQL for better column name handling
        const insertResult = await db.execute(
          `INSERT INTO users 
           (username, password, email, email_verified, google_id, google_profile_url, avatar_url) 
           VALUES ($1, $2, $3, true, $4, $5, $6) 
           RETURNING *`,
          [
            username, 
            password, 
            profile.emails?.[0]?.value || `${username}@placeholder.com`,
            profile.id,
            profile._json.picture || null,
            profile._json.picture || null
          ]
        );
        
        if (!insertResult.rows || insertResult.rows.length === 0) {
          throw new Error('Failed to create user');
        }
        
        const newUser = insertResult.rows[0];
        console.log('Created new user with Google auth:', newUser.id);
        
        return done(null, {
          id: newUser.id,
          username: newUser.username,
          email: newUser.email,
          isAdmin: false // New users are not admins by default
        });
        
      } catch (dbError) {
        console.error('Database error during Google auth:', dbError);
        return done(new Error('Database error during authentication'));
      }
    } catch (err) {
      console.error('Google authentication error:', err);
      return done(err);
    }
  }));

  // Setup Google auth routes
  app.get('/auth/google', (req, res, next) => {
    console.log('Google auth initial request received');
    
    // Add extensive logging of the request
    console.log('Google auth request headers:', {
      host: req.headers.host,
      referer: req.headers.referer,
      origin: req.headers.origin,
      query: req.query
    });
    
    // Create special auth options to force account selection
    const authOptions = { 
      scope: ['profile', 'email'],
      prompt: 'select_account', // Always show account selector
      accessType: 'online',
      state: Date.now().toString(), // Add unique state to prevent CSRF and cache issues
      includeGrantedScopes: false,
      approvalPrompt: 'force'
    };
    
    console.log('Google auth options:', authOptions);
    
    passport.authenticate('google', authOptions)(req, res, next);
  });

  app.get('/auth/google/callback', (req, res, next) => {
    console.log('Google auth callback received');
    
    // Log request details for debugging
    console.log('Callback request details:', {
      query: req.query,
      cookies: req.cookies,
      sessionID: req.sessionID
    });
    
    // Check for Google auth errors
    if (req.query.error) {
      console.error('Google auth error from callback:', req.query.error);
      return res.redirect(`/login?error=${req.query.error}&source=google`);
    }
    
    // Handle authentication
    passport.authenticate('google', { session: true }, (err: any, user: any, info: any) => {
      if (err) {
        console.error('Google auth callback error:', err);
        return res.redirect('/login?error=google-auth-failed&msg=' + encodeURIComponent(err.message));
      }
      
      if (!user) {
        console.error('Google auth callback: No user returned');
        return res.redirect('/login?error=no-user');
      }
      
      console.log('Google user authenticated:', user.id);
      
      // Log in the user
      req.login(user, (loginErr: any) => {
        if (loginErr) {
          console.error('Login error:', loginErr);
          return res.redirect('/login?error=session-error');
        }
        
        console.log('Google auth successful, user logged in:', user.id);
        
        // Create JWT token
        const jwt = require('jsonwebtoken');
        const JWT_SECRET = process.env.JWT_SECRET || process.env.REPL_ID || 'fishing-app-jwt-secret';
        
        const token = jwt.sign({
          id: user.id,
          username: user.username,
          isAdmin: !!user.isAdmin
        }, JWT_SECRET, { expiresIn: '7d' });
        
        // Set cookie
        res.cookie('token', token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        });
        
        // Redirect to home page
        res.redirect('/');
      });
    })(req, res, next);
  });
  
  console.log('Google authentication routes configured successfully');
  return true;
}