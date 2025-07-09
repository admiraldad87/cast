/**
 * Facebook Authentication Module - Production Optimized Version
 * 
 * This module is specifically designed for the production environment.
 * It implements Facebook authentication with strict HTTPS and domain requirements.
 */

import passport from 'passport';
import express from 'express';
import { Strategy as FacebookStrategy } from 'passport-facebook';
import { randomBytes } from 'crypto';
import { db } from '@db';
import { users } from '@shared/schema';
import { eq, sql } from 'drizzle-orm';
import { crypto } from '../auth';
import { SessionData } from 'express-session';

// JWT secret for token generation
const JWT_SECRET = process.env.JWT_SECRET || process.env.REPL_ID || 'facebook-auth-secret';

export async function setupFacebookProductionAuth(app: express.Express): Promise<boolean> {
  // Verify we have Facebook auth credentials
  if (!process.env.FACEBOOK_APP_ID || !process.env.FACEBOOK_APP_SECRET) {
    console.log('Facebook Production Auth: Missing credentials, auth disabled');
    return false;
  }

  try {
    console.log('Setting up Facebook authentication for PRODUCTION');
    
    // Always use a fully qualified HTTPS callback URL for Facebook in production
    const productionDomain = 'ourcasts.com';
    const callbackURL = `https://${productionDomain}/auth/facebook/callback`;
    
    console.log(`Facebook Production Auth: Using callback URL: ${callbackURL}`);
    
    // Configure Facebook strategy for production
    passport.use(new FacebookStrategy({
      clientID: process.env.FACEBOOK_APP_ID,
      clientSecret: process.env.FACEBOOK_APP_SECRET,
      callbackURL,
      profileFields: ['id', 'displayName', 'photos'],
      enableProof: true, // Enhances security for Facebook auth
    }, async (accessToken, refreshToken, profile, done) => {
      try {
        console.log('Facebook authentication successful, profile:', profile);
        
        // Check if the user already exists by Facebook ID using raw SQL
        // This avoids TypeScript schema validation issues
        const existingUserByFacebookIdResult = await db.execute(
          sql`SELECT * FROM users WHERE facebook_id = ${profile.id} LIMIT 1`
        );
        
        const existingUserByFacebookId = existingUserByFacebookIdResult.rows?.[0];
          
        if (existingUserByFacebookId) {
          // User exists, update their Facebook information with raw SQL
          const profilePicture = profile.photos && profile.photos[0] ? profile.photos[0].value : null;
          
          await db.execute(
            sql`UPDATE users 
                SET facebook_profile_url = ${profilePicture}, 
                    avatar_url = COALESCE(avatar_url, ${profilePicture})
                WHERE id = ${existingUserByFacebookId.id}`
          );
          
          const updatedUserResult = await db.execute(
            sql`SELECT * FROM users WHERE id = ${existingUserByFacebookId.id} LIMIT 1`
          );
          
          const updatedUser = updatedUserResult.rows?.[0];
          
          return done(null, updatedUser);
        }
        
        // Check if user exists with the same email
        let existingUserByEmail = null;
        if (profile.emails && profile.emails[0]?.value) {
          const existingUserByEmailResult = await db.execute(
            sql`SELECT * FROM users WHERE email = ${profile.emails[0].value} LIMIT 1`
          );
          
          existingUserByEmail = existingUserByEmailResult.rows?.[0];
        }
        
        if (existingUserByEmail) {
          // Link Facebook account to existing user using raw SQL
          const profilePicture = profile.photos && profile.photos[0] ? profile.photos[0].value : null;
          
          await db.execute(
            sql`UPDATE users 
                SET facebook_id = ${profile.id}, 
                    facebook_profile_url = ${profilePicture}, 
                    avatar_url = COALESCE(avatar_url, ${profilePicture}),
                    email_verified = true
                WHERE id = ${existingUserByEmail.id}`
          );
          
          const updatedUserResult = await db.execute(
            sql`SELECT * FROM users WHERE id = ${existingUserByEmail.id} LIMIT 1`
          );
          
          const updatedUser = updatedUserResult.rows?.[0];
          
          return done(null, updatedUser);
        }
        
        // Create a new user if they don't exist
        // Use displayName as username if available, or use unique Facebook ID
        let username = profile.displayName?.replace(/\s+/g, '') || '';
        if (profile.emails && profile.emails[0]?.value) {
          username = profile.emails[0].value.split('@')[0];
        }
        
        // Make sure username is unique by adding Facebook ID
        username = `${username}_fb${profile.id.substring(0, 6)}`;
        
        // Generate a random password for the new user
        const generatedPassword = randomBytes(16).toString('hex');
        const hashedPassword = await crypto.hash(generatedPassword);
        
        const profilePicture = profile.photos && profile.photos[0] ? profile.photos[0].value : null;
        
        // Insert new user with raw SQL
        const newUserResult = await db.execute(
          sql`INSERT INTO users 
              (username, email, password, facebook_id, facebook_profile_url, avatar_url, email_verified) 
              VALUES 
              (${username}, ${profile.emails?.[0]?.value || `${username}@facebook.placeholder.com`}, 
               ${hashedPassword}, ${profile.id}, ${profilePicture}, ${profilePicture}, true)
              RETURNING *`
        );
        
        const newUser = newUserResult.rows?.[0];
        
        return done(null, newUser);
      } catch (err) {
        console.error('Facebook authentication error:', err);
        return done(err);
      }
    }));

    // Configure Facebook auth routes
    
    // Main Facebook login route
    app.get('/auth/facebook', (req, res, next) => {
      console.log('Facebook Production Auth: Initiating Facebook authentication');
      
      // In production, ALWAYS use the normal Facebook authentication flow
      // Note: Removed 'email' scope as it requires Facebook app review
      // Using only basic public_profile which is automatically approved
      passport.authenticate('facebook', { 
        scope: ['public_profile'] 
      })(req, res, next);
    });

    // Facebook callback route
    app.get('/auth/facebook/callback', 
      passport.authenticate('facebook', { 
        failureRedirect: '/login?error=facebook-auth-failed',
        session: true
      }),
      (req, res) => {
        // Handle successful authentication
        console.log('Facebook authentication successful, redirecting user');
        
        // Check if there was a redirect URL stored in the session
        const redirectUrl = req.session.redirectUrl || '/';
        delete req.session.redirectUrl;
        
        // Redirect to the original URL or home page
        res.redirect(redirectUrl);
      }
    );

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
        facebookConnected: !!user.facebook_id,
        facebookProfileUrl: user.facebook_profile_url || null
      });
    });

    // Add diagnostic endpoint to check domain and connection settings
    app.get('/api/auth/facebook/connection-check', (req, res) => {
      const secureConnection = req.secure || req.headers['x-forwarded-proto'] === 'https';
      
      return res.json({
        appId: process.env.FACEBOOK_APP_ID ? 'configured' : 'missing',
        appSecret: process.env.FACEBOOK_APP_SECRET ? 'configured' : 'missing',
        callbackURL,
        secureConnection,
        host: req.hostname,
        headers: {
          'x-forwarded-proto': req.headers['x-forwarded-proto'],
          'x-forwarded-host': req.headers['x-forwarded-host'],
          'host': req.headers.host
        },
        timestamp: new Date().toISOString()
      });
    });

    return true;
  } catch (error) {
    console.error('Error setting up Facebook production authentication:', error);
    return false;
  }
}