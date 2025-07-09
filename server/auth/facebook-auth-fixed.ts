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
    
    // Define the verification callback using social integration system with enhanced debugging
    const facebookVerifyCallback = async (accessToken: string, refreshToken: string, profile: any, done: any, req?: any) => {
      try {
        console.log('🔍 FACEBOOK VERIFY CALLBACK DEBUG - START');
        console.log('Facebook Auth: Access token present:', !!accessToken);
        console.log('Facebook Auth: Refresh token present:', !!refreshToken);
        console.log('Facebook Auth: Profile received:', !!profile);
        console.log('Facebook Auth: Profile ID:', profile?.id);
        console.log('Facebook Auth: Profile displayName:', profile?.displayName);
        console.log('Facebook Auth: Profile name:', profile?.name);
        console.log('Facebook Auth: Profile emails:', profile?.emails);
        console.log('Facebook Auth: Profile location:', profile?.location);
        console.log('Facebook Auth: Profile photos:', profile?.photos);
        console.log('Facebook Auth: Full profile object:', JSON.stringify(profile, null, 2));
        console.log('Facebook Auth: Request object present:', !!req);
        console.log('Facebook Auth: Session ID:', req?.sessionID);
        
        if (!profile || !profile.id) {
          console.error('🚨 Facebook Auth: Invalid profile received');
          return done(new Error('Invalid Facebook profile received'));
        }
        
        // Use the new social integration handler with proper session ID
        const sessionId = req?.sessionID || 'temp-session';
        console.log('Facebook Auth: Using session ID:', sessionId);
        
        console.log('Facebook Auth: Calling handleSocialAuthCallback...');
        const result = await handleSocialAuthCallback(profile.id, 'facebook', profile, sessionId);
        console.log('Facebook Auth: handleSocialAuthCallback result:', result);
        
        if (result.action === 'login') {
          // User exists and has Facebook linked - direct login
          console.log('✅ Facebook Auth: Direct login for existing user');
          console.log('Facebook Auth: User object:', JSON.stringify(result.user, null, 2));
          console.log('🔍 FACEBOOK VERIFY CALLBACK DEBUG - LOGIN SUCCESS END');
          return done(null, result.user);
        } else {
          // User needs integration or registration - don't authenticate yet
          console.log(`✅ Facebook Auth: Redirecting to ${result.action} flow`);
          console.log('🔍 FACEBOOK VERIFY CALLBACK DEBUG - INTEGRATION/REGISTER END');
          // Return false to indicate authentication should not proceed
          return done(null, false, { action: result.action });
        }
        
      } catch (error) {
        console.error('🚨 Facebook Auth: Error in verify callback:', error);
        console.error('🚨 Error type:', typeof error);
        console.error('🚨 Error message:', error.message);
        console.error('🚨 Error stack:', error.stack);
        console.error('🔍 FACEBOOK VERIFY CALLBACK DEBUG - ERROR END');
        return done(error);
      }
    };
    
    // Configure Facebook strategy with enhanced settings and debugging
    console.log('🔍 FACEBOOK STRATEGY SETUP DEBUG');
    console.log('Facebook Strategy: Client ID:', process.env.FACEBOOK_APP_ID ? 'Present' : 'MISSING');
    console.log('Facebook Strategy: Client Secret:', process.env.FACEBOOK_APP_SECRET ? 'Present' : 'MISSING');
    console.log('Facebook Strategy: Callback URL:', callbackURL);
    console.log('Facebook Strategy: Profile Fields:', ['id', 'displayName', 'name', 'emails', 'location', 'photos']);
    console.log('Facebook Strategy: Scope:', ['public_profile', 'email', 'user_location']);
    
    passport.use('facebook', new FacebookStrategy({
      clientID: process.env.FACEBOOK_APP_ID!,
      clientSecret: process.env.FACEBOOK_APP_SECRET!,
      callbackURL,
      profileFields: ['id', 'displayName', 'name', 'emails', 'location', 'photos'],
      scope: ['public_profile', 'email', 'user_location'], // Request proper permissions
      state: true, // Enable state parameter for CSRF protection
      enableProof: false // Disable app secret proof for simplicity
    }, facebookVerifyCallback));
    
    console.log('✅ Facebook Strategy configured successfully');

    // Configure Facebook auth routes
    
    // Main Facebook login route with enhanced debugging
    app.get('/auth/facebook', (req, res, next) => {
      console.log('🔍 FACEBOOK AUTH INITIATION DEBUG - START');
      console.log('Facebook Auth: Request headers:', JSON.stringify(req.headers, null, 2));
      console.log('Facebook Auth: Request query:', JSON.stringify(req.query, null, 2));
      console.log('Facebook Auth: Session ID:', req.sessionID);
      console.log('Facebook Auth: User agent:', req.get('User-Agent'));
      console.log('Facebook Auth: Referer:', req.get('Referer'));
      
      // Store the dynamic callback URL in session
      // Passport will use this for verification later
      const dynamicCallbackUrl = getDynamicCallbackUrl(req);
      req.session.facebookCallbackUrl = dynamicCallbackUrl;

      console.log(`Facebook Auth: Using dynamic callback URL for this request: ${dynamicCallbackUrl}`);
      console.log('Facebook Auth: Environment variables check:');
      console.log('Facebook Auth: FACEBOOK_APP_ID present:', !!process.env.FACEBOOK_APP_ID);
      console.log('Facebook Auth: FACEBOOK_APP_SECRET present:', !!process.env.FACEBOOK_APP_SECRET);
      console.log('Facebook Auth: NODE_ENV:', process.env.NODE_ENV);
      console.log('Facebook Auth: BYPASS_FACEBOOK_OAUTH:', process.env.BYPASS_FACEBOOK_OAUTH);
      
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
          profileFields: ['id', 'displayName', 'name', 'emails', 'location', 'photos']
        }, facebookVerifyCallback);
        
        // Use the dynamic strategy for this request
        // Note: Removed 'email' scope as it requires Facebook app review
        // Using only basic public_profile which is automatically approved
        console.log('✅ Facebook Auth: Using dynamic strategy with proper scope (email, location)');
        console.log('🔍 FACEBOOK AUTH INITIATION DEBUG - PASSPORT AUTHENTICATE START');
        
        passport.authenticate(dynamicAuthStrategy, { 
          scope: ['public_profile', 'email', 'user_location'] 
        })(req, res, next);
      }
    });

    // Facebook callback route with comprehensive debugging
    app.get('/auth/facebook/callback', (req, res, next) => {
      console.log('🔍 FACEBOOK AUTH CALLBACK DEBUG - START');
      console.log('Facebook Auth: Callback received with query params:', JSON.stringify(req.query, null, 2));
      console.log('Facebook Auth: Request headers:', JSON.stringify(req.headers, null, 2));
      console.log('Facebook Auth: Session ID:', req.sessionID);
      console.log('Facebook Auth: Request URL:', req.url);
      console.log('Facebook Auth: Request method:', req.method);
      
      // Check for error from Facebook
      if (req.query.error) {
        console.error(`🚨 Facebook Auth: Error returned from Facebook: ${req.query.error}`);
        console.error(`🚨 Facebook Auth: Error reason: ${req.query.error_reason}`);
        console.error(`🚨 Facebook Auth: Error description: ${req.query.error_description}`);
        console.error(`🚨 Facebook Auth: Error code: ${req.query.error_code}`);
        
        // Enhanced error logging
        console.error('🚨 FACEBOOK ERROR DETAILS:', {
          error: req.query.error,
          error_reason: req.query.error_reason,
          error_description: req.query.error_description,
          error_code: req.query.error_code,
          state: req.query.state,
          timestamp: new Date().toISOString()
        });
        
        // Redirect with specific error
        return res.redirect(`/login?error=facebook-${req.query.error}&debug=callback-error`);
      }
      
      // Log successful callback initiation
      console.log('✅ Facebook Auth: No error in callback, proceeding with authentication');
      console.log('Facebook Auth: Code present:', !!req.query.code);
      console.log('Facebook Auth: State present:', !!req.query.state);
      
      // Use passport authentication with custom callback handling
      passport.authenticate('facebook', (err, user, info) => {
        console.log('🔍 FACEBOOK PASSPORT AUTHENTICATE CALLBACK');
        console.log('Facebook Auth: Passport callback - Error:', err);
        console.log('Facebook Auth: Passport callback - User:', user ? 'User object present' : 'No user');
        console.log('Facebook Auth: Passport callback - Info:', info);
        
        if (err) {
          console.error('🚨 Facebook callback error:', err);
          console.error('🚨 Error type:', typeof err);
          console.error('🚨 Error stack:', err.stack);
          console.error('🚨 Error message:', err.message);
          
          // Enhanced error logging for different error types
          if (err.code === 'ECONNRESET') {
            console.error('🚨 Connection reset error - possible network issue');
          } else if (err.code === 'ENOTFOUND') {
            console.error('🚨 DNS lookup failed - possible network issue');
          } else if (err.message && err.message.includes('timeout')) {
            console.error('🚨 Timeout error - Facebook API not responding');
          }
          
          return res.redirect('/login?error=facebook-auth-failed&debug=passport-error');
        }
        
        if (!user) {
          console.log('🔍 Facebook Auth: No user returned from passport');
          console.log('Facebook Auth: Info object:', JSON.stringify(info, null, 2));
          
          // Check if we have an action from the verification callback
          if (info && info.action) {
            console.log(`✅ Facebook Auth: Redirecting to ${info.action} flow`);
            return res.redirect('/facebook-integration');
          }
          
          console.log('🚨 Facebook Auth: No user and no action, authentication failed');
          return res.redirect('/login?error=facebook-auth-failed&debug=no-user-no-action');
        }
        
        // User authenticated successfully - log them in
        console.log('✅ Facebook Auth: User object received, attempting login');
        console.log('Facebook Auth: User ID:', user.id);
        console.log('Facebook Auth: User username:', user.username);
        
        req.logIn(user, (loginErr) => {
          if (loginErr) {
            console.error('🚨 Login error:', loginErr);
            console.error('🚨 Login error type:', typeof loginErr);
            console.error('🚨 Login error stack:', loginErr.stack);
            return res.redirect('/login?error=login-failed&debug=req-login-error');
          }
          
          console.log('✅ Facebook Auth: User logged in successfully');
          console.log('🔍 FACEBOOK AUTH CALLBACK DEBUG - SUCCESS END');
          return res.redirect('/');
        });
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