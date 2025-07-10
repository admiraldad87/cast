/**
 * Authentication module index
 * 
 * This module sets up all authentication strategies and provides
 * a clean interface for initializing authentication in the application.
 */

import passport from 'passport';
import express from 'express';
import { setupTikTokAuth } from './tiktok-conditional';
// Import the COMPLETELY rewritten Google authentication implementation
import { setupGoogleAuth } from './google-auth-fixed';
// Import Facebook authentication implementations
// Using the fixed version with dynamic callback URL detection
import { setupFacebookAuth } from './facebook-auth-fixed';

export async function setupAuthentication(app: express.Express) {
  // Initialize passport
  app.use(passport.initialize());

  // Setup authentication strategies (only if configuration is available)
  const tiktokConfigured = await setupTikTokAuth(app);
  const googleConfigured = await setupGoogleAuth(app);
  
  // Use the new fixed Facebook auth with dynamic callback URL generation
  console.log('Using enhanced Facebook authentication with dynamic callback URLs');
  const facebookConfigured = await setupFacebookAuth(app);

  // Setup TikTok auth routes
  if (tiktokConfigured) {
    // TikTok login route with debugging
    app.get('/api/auth/tiktok', (req: express.Request, res: express.Response, next: express.NextFunction) => {
      console.log('🔍 TIKTOK AUTH INITIATION DEBUG');
      console.log('TikTok Auth: Request received at /api/auth/tiktok');
      console.log('TikTok Auth: Session ID:', req.sessionID);
      console.log('TikTok Auth: User agent:', req.get('User-Agent'));
      console.log('TikTok Auth: Referer:', req.get('Referer'));
      console.log('TikTok Auth: Environment variables check:', {
        'TIKTOK_CLIENT_ID': process.env.TIKTOK_CLIENT_ID ? 'Present' : 'MISSING',
        'TIKTOK_CLIENT_SECRET': process.env.TIKTOK_CLIENT_SECRET ? 'Present' : 'MISSING',
        'TIKTOK_CALLBACK_URL': process.env.TIKTOK_CALLBACK_URL ? 'Present' : 'MISSING'
      });
      
      passport.authenticate('tiktok')(req, res, next);
    });

    // TikTok callback route with comprehensive debugging
    app.get('/api/auth/tiktok/callback', (req: express.Request, res: express.Response, next: express.NextFunction) => {
      console.log('🔍 TIKTOK CALLBACK ROUTE DEBUG');
      console.log('TikTok Callback: Query parameters:', req.query);
      console.log('TikTok Callback: Headers:', req.headers);
      console.log('TikTok Callback: Session ID:', req.sessionID);
      console.log('TikTok Callback: Session data:', req.session);
      console.log('TikTok Callback: Body:', req.body);
      
      passport.authenticate('tiktok', { 
        failureRedirect: '/login?error=tiktok_auth_failed',
        session: false
      })(req, res, (err: any) => {
        console.log('🔍 TIKTOK CALLBACK AUTHENTICATION RESULT');
        console.log('TikTok Callback: Authentication error:', err);
        console.log('TikTok Callback: User object:', req.user);
        
        if (err) {
          console.error('🚨 TikTok authentication failed:', err);
          return res.redirect('/login?error=tiktok_auth_error');
        }
        
        if (!req.user) {
          console.error('🚨 TikTok authentication returned no user');
          return res.redirect('/login?error=tiktok_no_user');
        }
        
        // Check if this requires integration or registration
        if (req.user._requiresIntegration) {
          console.log('✅ TikTok Auth: Redirecting to integration page');
          return res.redirect('/tiktok-integration');
        }
        
        // Successful authentication
        console.log('✅ TikTok Auth: Authentication successful, redirecting to home');
        res.redirect('/');
      });
    });
  } else {
    // Add dummy routes for TikTok auth to prevent 404 errors
    app.get('/api/auth/tiktok', (req: express.Request, res: express.Response) => {
      res.status(503).json({
        error: 'TikTok authentication is not configured',
        message: 'Please configure TIKTOK_CLIENT_ID, TIKTOK_CLIENT_SECRET, and TIKTOK_CALLBACK_URL environment variables'
      });
    });

    app.get('/api/auth/tiktok/callback', (req: express.Request, res: express.Response) => {
      res.status(503).json({
        error: 'TikTok authentication is not configured',
        message: 'Please configure TIKTOK_CLIENT_ID, TIKTOK_CLIENT_SECRET, and TIKTOK_CALLBACK_URL environment variables'
      });
    });
  }

  // Authentication status endpoint
  app.get('/api/auth/status', (req: express.Request, res: express.Response) => {
    res.json({
      services: {
        google: {
          configured: googleConfigured,
          enabled: googleConfigured,
          loginUrl: '/auth/google'
        },
        facebook: {
          configured: facebookConfigured,
          enabled: facebookConfigured,
          loginUrl: '/auth/facebook'
        },
        tiktok: {
          configured: tiktokConfigured,
          enabled: tiktokConfigured,
          loginUrl: '/api/auth/tiktok'
        }
      },
      version: '1.0.0'
    });
  });

  // Setup Google auth routes - now implemented directly in google-auth-fixed.ts
  if (googleConfigured) {
    // Routes are already set up in the google-auth-fixed.ts module
    console.log('Google authentication routes configured via specialized module');

    // Google auth status endpoint
    app.get('/api/auth/google/status', (req: express.Request, res: express.Response) => {
      if (!req.isAuthenticated()) {
        return res.json({ 
          authenticated: false,
          googleConnected: false
        });
      }
      
      const user = req.user as Express.User;
      return res.json({
        authenticated: true,
        googleConnected: !!user.googleId,
        googleProfileUrl: user.googleProfileUrl || null
      });
    });
  } else {
    // Add dummy routes for Google auth to prevent 404 errors
    app.get('/auth/google', (req: express.Request, res: express.Response) => {
      res.status(503).json({
        error: 'Google authentication is not configured',
        message: 'Please configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET environment variables'
      });
    });

    app.get('/auth/google/callback', (req: express.Request, res: express.Response) => {
      res.status(503).json({
        error: 'Google authentication is not configured',
        message: 'Please configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET environment variables'
      });
    });

    app.get('/api/auth/google/status', (req: express.Request, res: express.Response) => {
      res.json({ 
        authenticated: false,
        googleConnected: false,
        configured: false
      });
    });
  }

  return {
    tiktokConfigured,
    googleConfigured,
    facebookConfigured
  };
}