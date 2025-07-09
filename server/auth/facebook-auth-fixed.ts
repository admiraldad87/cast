/**
 * Facebook Authentication Module
 * 
 * This module implements Facebook authentication for the application
 * using the Passport Facebook strategy.
 */

import passport from 'passport';
import express from 'express';
import { Strategy as FacebookStrategy } from 'passport-facebook';
import { randomBytes } from 'crypto';
import { db } from '@db';
import { users } from '@shared/schema';
import { eq, sql } from 'drizzle-orm';
import { crypto } from '../auth';
import { setupFacebookDiagnostics } from './facebook-diagnostic';
import { setupFacebookUrlDebug } from './facebook-debug-url';
import { handleSocialAuthCallback } from './social-integration.js';

// Extend SessionData to include our redirect URL and callback URL
declare module 'express-session' {
  interface SessionData {
    redirectUrl?: string;
    facebookCallbackUrl?: string;
  }
}

// JWT secret for token generation
const JWT_SECRET = process.env.JWT_SECRET || process.env.REPL_ID || 'facebook-auth-secret';

export async function setupFacebookAuth(app: express.Express): Promise<boolean> {
  // Check if Facebook authentication is configured
  const hasFacebookConfig = Boolean(
    process.env.FACEBOOK_APP_ID && 
    process.env.FACEBOOK_APP_SECRET
  );

  if (!hasFacebookConfig) {
    console.log('Facebook authentication credentials not found - Facebook auth disabled');
    return false;
  }

  try {
    console.log('Setting up Facebook authentication with available credentials');
    
    // For production, use ourcasts.com domain
    // For development, dynamically detect the domain
    // This gives us more flexibility across different environments
    const isDevelopment = process.env.NODE_ENV !== 'production';
    const preferredDomain = process.env.FACEBOOK_AUTH_DOMAIN || 'ourcasts.com';
    
    // Set a function that will determine the domain based on the request
    // This will be called for each authentication attempt
    const getDynamicCallbackUrl = (req: express.Request): string => {
      // Always use HTTPS for production and the main domain
      if (!isDevelopment) {
        return `https://${preferredDomain}/auth/facebook/callback`;
      }
      
      // In development, detect if we're running on Replit
      const replSlug = process.env.REPL_SLUG?.toLowerCase();
      const replOwner = process.env.REPL_OWNER?.toLowerCase();
      
      if (replSlug && replOwner) {
        const replitDomain = `${replSlug}.${replOwner}.repl.co`;
        console.log(`Facebook Auth: Using Replit domain: https://${replitDomain}/auth/facebook/callback`);
        return `https://${replitDomain}/auth/facebook/callback`;
      }
      
      // Fallback to request host with HTTPS
      const host = req.headers.host || req.hostname || preferredDomain;
      const protocol = 'https'; // Always use HTTPS for callback URLs
      
      console.log(`Facebook Auth: Dynamically generated callback URL for ${host} using ${protocol}`);
      return `${protocol}://${host}/auth/facebook/callback`;
    };
    
    // For initial setup we'll use the production domain, but the dynamic URL will be used during auth
    // In development, try to detect the current Replit domain
    const detectCallbackURL = () => {
      if (!isDevelopment) {
        return `https://${preferredDomain}/auth/facebook/callback`;
      }
      
      // Try to construct the Replit domain from environment variables
      const replSlug = process.env.REPL_SLUG?.toLowerCase();
      const replOwner = process.env.REPL_OWNER?.toLowerCase();
      
      if (replSlug && replOwner) {
        return `https://${replSlug}.${replOwner}.repl.co/auth/facebook/callback`;
      }
      
      // Fallback to the preferred domain
      return `https://${preferredDomain}/auth/facebook/callback`;
    };
    
    const callbackURL = detectCallbackURL();
    console.log(`Facebook Auth: Using callback URL: ${callbackURL}`);
    
    // Define the verification callback
    const facebookVerifyCallback = async (accessToken: string, refreshToken: string, profile: any, done: any) => {
      try {
        console.log('Facebook authentication successful, profile:', profile);
        
        // Check if the user already exists by Facebook ID
        const [existingUserByFacebookId] = await db
          .select()
          .from(users)
          .where(eq(users.facebookId, profile.id))
          .limit(1);
          
        if (existingUserByFacebookId) {
          // User exists, update their Facebook information
          const profilePicture = profile.photos && profile.photos[0] ? profile.photos[0].value : null;
          
          await db
            .update(users)
            .set({
              facebookProfileUrl: profilePicture,
              avatarUrl: existingUserByFacebookId.avatarUrl || profilePicture
            })
            .where(eq(users.id, existingUserByFacebookId.id));
            
          const [updatedUser] = await db
            .select()
            .from(users)
            .where(eq(users.id, existingUserByFacebookId.id))
            .limit(1);
            
          return done(null, {
            id: updatedUser.id,
            username: updatedUser.username,
            email: updatedUser.email,
            isAdmin: updatedUser.isAdmin || false,
            avatarUrl: updatedUser.avatarUrl,
            emailVerified: updatedUser.emailVerified,
            facebookId: updatedUser.facebookId,
            facebookProfileUrl: updatedUser.facebookProfileUrl
          });
        }
        
        // Since we removed email scope, we can't check for existing users by email
        // Instead, we'll create a new user account with Facebook data only
        console.log('Facebook Auth: Creating new user account from Facebook profile');
        
        // Create a new user with Facebook information
        const profilePicture = profile.photos && profile.photos[0] ? profile.photos[0].value : null;
        const displayName = profile.displayName || 'Facebook User';
        
        // Generate a unique username from Facebook display name
        const baseUsername = displayName.toLowerCase().replace(/[^a-z0-9]/g, '');
        let username = baseUsername || 'facebook_user';
        
        // Ensure username is unique by adding random suffix if needed
        const existingUsernames = await db
          .select({ username: users.username })
          .from(users)
          .where(sql`username LIKE ${username + '%'}`);
          
        if (existingUsernames.length > 0) {
          const randomSuffix = Math.floor(Math.random() * 9999);
          username = `${username}_${randomSuffix}`;
        }
        
        // Create temporary email since we can't get real email from Facebook
        const tempEmail = `${username}@facebook.temp`;
        
        // Generate a temporary password (user can reset it later)
        const hashedPassword = await crypto.hash(randomBytes(32).toString('hex'));
        
        const [newUser] = await db
          .insert(users)
          .values({
            username,
            email: tempEmail,
            password: hashedPassword,
            facebookId: profile.id,
            facebookProfileUrl: profilePicture,
            avatarUrl: profilePicture,
            emailVerified: false, // Can't verify email without email scope
            isAdmin: false
          })
          .returning();
          
        console.log(`Facebook Auth: Created new user with username: ${username}`);
        
        return done(null, {
          id: newUser.id,
          username: newUser.username,
          email: newUser.email,
          isAdmin: newUser.isAdmin || false,
          avatarUrl: newUser.avatarUrl,
          emailVerified: newUser.emailVerified,
          facebookId: newUser.facebookId,
          facebookProfileUrl: newUser.facebookProfileUrl
        });
      } catch (err) {
        console.error('Facebook authentication error:', err);
        return done(err);
      }
    };
    
    // Configure Facebook strategy with enhanced settings
    passport.use('facebook', new FacebookStrategy({
      clientID: process.env.FACEBOOK_APP_ID!,
      clientSecret: process.env.FACEBOOK_APP_SECRET!,
      callbackURL,
      profileFields: ['id', 'displayName', 'photos'],
      scope: ['public_profile'], // Explicitly set scope here too
      state: true, // Enable state parameter for CSRF protection
      enableProof: false // Disable app secret proof for simplicity
    }, facebookVerifyCallback));

    // Configure Facebook auth routes
    
    // Main Facebook login route
    app.get('/auth/facebook', (req, res, next) => {
      // Store the dynamic callback URL in session
      // Passport will use this for verification later
      const dynamicCallbackUrl = getDynamicCallbackUrl(req);
      req.session.facebookCallbackUrl = dynamicCallbackUrl;

      console.log(`Facebook Auth: Using dynamic callback URL for this request: ${dynamicCallbackUrl}`);
      
      // Detect if we're in development mode - this helps bypass the domain validation issues
      if (process.env.NODE_ENV !== 'production' && process.env.BYPASS_FACEBOOK_OAUTH === 'true') {
        console.log('Facebook Auth: Using development bypass mode');
        // In development, we'll bypass the OAuth flow and use a direct authentication method
        // This mock approach will create a "mocked" successful Facebook authentication
        const mockFacebookId = 'dev_fb_12345';
        const mockFacebookProfile = {
          id: mockFacebookId,
          displayName: 'Development User',
          emails: [{ value: 'dev-user@example.com' }],
          photos: [{ value: 'https://via.placeholder.com/150' }]
        };
        
        // Try to find if a user with this Facebook ID already exists
        db.select()
          .from(users)
          .where(sql`facebook_id = ${mockFacebookId}`)
          .limit(1)
          .then(async (existingUsers) => {
            try {
              let user;
              
              // Create a user if one doesn't exist already
              if (existingUsers.length === 0) {
                console.log('Facebook Auth: Creating mock development user');
                
                const hashedPassword = await crypto.hash('devpassword123');
                
                // Use raw SQL to avoid TypeScript errors with missing columns
                const result = await db.execute(sql`
                  INSERT INTO users 
                  (username, email, password, facebook_id, facebook_profile_url, avatar_url, email_verified) 
                  VALUES 
                  ('devuser_fb', 'dev-user@example.com', ${hashedPassword}, ${mockFacebookId}, 
                  'https://via.placeholder.com/150', 'https://via.placeholder.com/150', true)
                  RETURNING *
                `);
                
                user = result.rows?.[0];
              } else {
                user = existingUsers[0];
              }
              
              // Log in the user
              req.login(user, (err) => {
                if (err) {
                  console.error('Facebook Auth: Dev mode login error:', err);
                  return next(err);
                }
                
                // Redirect to success page
                const redirectUrl = req.session.redirectUrl || '/';
                delete req.session.redirectUrl;
                res.redirect(redirectUrl);
              });
            } catch (error) {
              console.error('Facebook Auth: Dev mode error:', error);
              res.redirect('/login?error=dev-facebook-auth-failed');
            }
          })
          .catch(error => {
            console.error('Facebook Auth: Dev mode database error:', error);
            res.redirect('/login?error=dev-facebook-db-error');
          });
      } else {
        // In production, use dynamic URL configured for this particular authentication attempt
        const dynamicAuthStrategy = new FacebookStrategy({
          clientID: process.env.FACEBOOK_APP_ID!,
          clientSecret: process.env.FACEBOOK_APP_SECRET!,
          callbackURL: dynamicCallbackUrl,
          profileFields: ['id', 'displayName', 'photos']
        }, facebookVerifyCallback);
        
        // Use the dynamic strategy for this request
        // Note: Removed 'email' scope as it requires Facebook app review
        // Using only basic public_profile which is automatically approved
        passport.authenticate(dynamicAuthStrategy, { 
          scope: ['public_profile'] 
        })(req, res, next);
      }
    });

    // Facebook callback route - simplified approach using the default strategy
    app.get('/auth/facebook/callback', (req, res, next) => {
      console.log('Facebook Auth: Callback received with query params:', req.query);
      
      // Check for error from Facebook
      if (req.query.error) {
        console.error(`Facebook Auth: Error returned from Facebook: ${req.query.error}`);
        console.error(`Facebook Auth: Error reason: ${req.query.error_reason}`);
        console.error(`Facebook Auth: Error description: ${req.query.error_description}`);
        
        // Redirect with specific error
        return res.redirect(`/login?error=facebook-${req.query.error}`);
      }
      
      // Use the default configured strategy for callback processing
      // This is simpler and more reliable than creating dynamic strategies
      console.log('Facebook Auth: Processing callback with default strategy');
      
      passport.authenticate('facebook', {
        failureRedirect: '/login?error=facebook-auth-failed',
        successRedirect: '/', // Simplified success redirect
        session: true
      })(req, res, next);
    });

    // Facebook auth status endpoint
    app.get('/api/auth/facebook/status', (req, res) => {
      if (!req.isAuthenticated()) {
        return res.json({ 
          authenticated: false,
          facebookConnected: false
        });
      }
      
      const user = req.user as Express.User;
      return res.json({
        authenticated: true,
        facebookConnected: !!user.facebookId,
        facebookProfileUrl: user.facebookProfileUrl || null
      });
    });
    
    // Set up diagnostic endpoints to help troubleshoot Facebook auth issues
    setupFacebookDiagnostics(app);
    
    // Set up URL debugging tools to analyze Facebook OAuth URL issues
    setupFacebookUrlDebug(app);
    
    console.log('Facebook Auth: Debugging endpoints enabled');

    return true;
  } catch (error) {
    console.error('Error setting up Facebook authentication:', error);
    return false;
  }
}