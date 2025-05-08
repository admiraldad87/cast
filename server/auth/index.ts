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
import { setupFacebookAuth } from './facebook-auth';
import { setupFacebookProductionAuth } from './facebook-production';

export async function setupAuthentication(app: express.Express) {
  // Initialize passport
  app.use(passport.initialize());

  // Setup authentication strategies (only if configuration is available)
  const tiktokConfigured = await setupTikTokAuth(app);
  const googleConfigured = await setupGoogleAuth(app);
  
  // Use production-optimized Facebook auth in production, development version otherwise
  let facebookConfigured;
  if (process.env.NODE_ENV === 'production') {
    console.log('Using production-optimized Facebook authentication');
    facebookConfigured = await setupFacebookProductionAuth(app);
  } else {
    console.log('Using development Facebook authentication');
    facebookConfigured = await setupFacebookAuth(app);
  }

  // Setup TikTok auth routes
  if (tiktokConfigured) {
    // TikTok login route
    app.get('/api/auth/tiktok', passport.authenticate('tiktok'));

    // TikTok callback route
    app.get('/api/auth/tiktok/callback', 
      passport.authenticate('tiktok', { 
        failureRedirect: '/login',
        session: false
      }),
      (req: express.Request, res: express.Response) => {
        // Handle successful authentication
        const user = req.user;

        // Create session or token here

        // Redirect to app
        res.redirect('/');
      }
    );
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