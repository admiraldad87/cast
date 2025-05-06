/**
 * Google Authentication Conditional Setup
 *
 * This module sets up Google authentication only if the required environment
 * variables are available.
 */

import passport from 'passport';
import express from 'express';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { users } from '@db/schema';
import { db } from '@db';
import { eq } from 'drizzle-orm';
import { randomBytes } from 'crypto';
import { crypto } from '../auth';

export async function setupGoogleAuth(app: express.Express): Promise<boolean> {
  // Check if Google credentials are configured
  const googleConfigured = Boolean(
    process.env.GOOGLE_CLIENT_ID && 
    process.env.GOOGLE_CLIENT_SECRET
  );

  if (!googleConfigured) {
    console.log('Google authentication credentials not available - Google auth disabled');
    return false;
  }

  // For this fix, we'll enable Google auth in all environments
  // Previously we had disabled it in development mode
  const isProduction = process.env.NODE_ENV === 'production';
  console.log('Google authentication environment check:', {
    environment: process.env.NODE_ENV || 'undefined',
    isProduction,
    clientIdExists: !!process.env.GOOGLE_CLIENT_ID,
    clientSecretExists: !!process.env.GOOGLE_CLIENT_SECRET
  });

  console.log('Setting up Google authentication for production environment');

  // Determine the appropriate callback URL based on environment
  // For Replit development environment, we use the Replit URL
  // For production, we use the OurCasts domain
  let callbackURL = '/auth/google/callback'; // Relative URL works for most environments
  
  // If we have an explicit domain set in env vars, use that
  if (process.env.APP_DOMAIN) {
    const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
    callbackURL = `${protocol}://${process.env.APP_DOMAIN}/auth/google/callback`;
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
  }, async (req, accessToken, refreshToken, profile, done) => {
    // Log additional request information for debugging
    console.log('Google Strategy callback triggered from IP:', req.ip);
    console.log('User Agent:', req.headers['user-agent']);
    try {
      console.log('Google authentication successful, profile:', profile);
      
      // Check if the user already exists by Google ID
      const [existingUserByGoogleId] = await db
        .select()
        .from(users)
        .where(eq(users.googleId, profile.id))
        .limit(1);
        
      if (existingUserByGoogleId) {
        // User exists, update their Google information
        await db
          .update(users)
          .set({
            googleProfileUrl: profile._json.picture || null,
            avatarUrl: existingUserByGoogleId.avatarUrl || profile._json.picture || null
          })
          .where(eq(users.id, existingUserByGoogleId.id));
          
        const [updatedUser] = await db
          .select()
          .from(users)
          .where(eq(users.id, existingUserByGoogleId.id))
          .limit(1);
          
        return done(null, {
          id: updatedUser.id,
          username: updatedUser.username,
          email: updatedUser.email,
          isAdmin: updatedUser.isAdmin || false,
          avatarUrl: updatedUser.avatarUrl,
          emailVerified: updatedUser.emailVerified,
          googleId: updatedUser.googleId,
          googleProfileUrl: updatedUser.googleProfileUrl
        });
      }
      
      // Check if user exists with the same email
      if (profile.emails && profile.emails[0]?.value) {
        const [existingUserByEmail] = await db
          .select()
          .from(users)
          .where(eq(users.email, profile.emails[0].value))
          .limit(1);
          
        if (existingUserByEmail) {
          console.log(`Found existing account with email ${profile.emails[0].value}, linking with Google ID ${profile.id}`);
          
          try {
            // Link Google account to existing user
            // Use raw SQL query to ensure column names match exactly
            const linkGoogleResult = await db.execute(`
              UPDATE users 
              SET google_id = $1, google_profile_url = $2, avatar_url = $3, email_verified = true 
              WHERE id = $4 
              RETURNING *
            `, [
              profile.id,
              profile._json.picture || null,
              existingUserByEmail.avatar_url || profile._json.picture || null,
              existingUserByEmail.id
            ]);
            
            if (!linkGoogleResult || !linkGoogleResult.rows || linkGoogleResult.rows.length === 0) {
              console.error('Failed to link Google account to existing user');
              return done(new Error('Failed to link Google account to your existing email account. Please try again or contact support.'));
            }
            
            const updatedUser = linkGoogleResult.rows[0];
            console.log('Successfully linked Google account to existing user with ID:', updatedUser.id);
            
            return done(null, {
              id: updatedUser.id,
              username: updatedUser.username,
              email: updatedUser.email,
              isAdmin: updatedUser.is_admin || false,
              avatarUrl: updatedUser.avatar_url,
              emailVerified: updatedUser.email_verified,
              googleId: updatedUser.google_id,
              googleProfileUrl: updatedUser.google_profile_url
            });
          } catch (linkError) {
            console.error('Error linking Google account to existing user:', linkError);
            
            // Provide more specific error messaging for users with existing accounts
            if (linkError instanceof Error) {
              console.error('Link error details:', {
                message: linkError.message,
                stack: linkError.stack
              });
            }
            
            return done(new Error('We found an existing account with your email. There was an issue linking your Google account to it. Please try logging in with your password first.'));
          }
        }
      }
      
      // Create a new user if they don't exist
      // Use email or part of email as username if available, or use unique Google ID
      let username = profile.displayName?.replace(/\s+/g, '') || '';
      if (profile.emails && profile.emails[0]?.value) {
        username = profile.emails[0].value.split('@')[0];
      }
      
      // Make sure username is unique by adding Google ID
      username = `${username}_g${profile.id.substring(0, 6)}`;
      
      // Generate a random password for the new user
      const generatedPassword = randomBytes(16).toString('hex');
      const hashedPassword = await crypto.hash(generatedPassword);
      
      try {
        // Define the basic properties that are guaranteed to exist in schema
        const userValues = {
          username,
          password: hashedPassword,
          email: profile.emails?.[0]?.value || `${username}@google.placeholder.com`,
          email_verified: true, // Auto-verify for Google logins
          avatar_url: profile._json.picture || null,
        };
        
        // Log user creation attempt but without sensitive information
        console.log('Creating new Google user with values:', {
          ...userValues,
          password: '[REDACTED]' // Don't log the actual password
        });
        
        // First insert the basic user with raw SQL query to ensure column names match exactly
        const createUserResult = await db.execute(`
          INSERT INTO users (username, password, email, email_verified, avatar_url) 
          VALUES ($1, $2, $3, $4, $5) 
          RETURNING *
        `, [
          userValues.username, 
          userValues.password, 
          userValues.email, 
          userValues.email_verified, 
          userValues.avatar_url
        ]);
        
        if (!createUserResult || !createUserResult.rows || createUserResult.rows.length === 0) {
          throw new Error('Failed to create user - no rows returned');
        }
        
        const newUser = createUserResult.rows[0];
        console.log('Successfully created basic user with ID:', newUser.id);
        
        // Update with Google-specific info using raw SQL to ensure column names match DB exactly
        const googleUpdateResult = await db.execute(`
          UPDATE users 
          SET google_id = $1, google_profile_url = $2 
          WHERE id = $3 
          RETURNING *
        `, [
          profile.id,
          profile._json.picture || null,
          newUser.id
        ]);
        
        if (!googleUpdateResult || !googleUpdateResult.rows || googleUpdateResult.rows.length === 0) {
          console.warn('Failed to update Google fields, using basic user');
          return done(null, newUser);
        }
        
        const updatedUser = googleUpdateResult.rows[0];
        console.log('Successfully updated user with Google info, ID:', updatedUser.id);
        
        // Add additional logging about the user format being returned
        console.log('Returning Google auth user to passport:', {
          id: updatedUser.id,
          username: updatedUser.username,
          email: updatedUser.email,
          // Don't log the full user object as it contains sensitive data
        });
        
        // Use the updated user for the rest of the function
        return done(null, updatedUser);
      } catch (insertError) {
        console.error('Error creating new Google user:', insertError);
        return done(new Error('Failed to create user account with Google authentication'));
      }
    } catch (err) {
      console.error('Google authentication error:', err);
      
      // Log more detailed error information for debugging SQL issues
      if (err instanceof Error) {
        console.error('Error details:', {
          message: err.message,
          stack: err.stack,
          name: err.name
        });
        
        // Log specific SQL error information if available
        if ('code' in err) {
          console.error('SQL error code:', (err as any).code);
        }
        if ('detail' in err) {
          console.error('SQL error detail:', (err as any).detail);
        }
      }
      
      // Pass a more user-friendly error to the callback
      return done(new Error('Authentication failed. Please try again or contact support.'));
    }
  }));

  // Setup Google auth routes
  app.get('/auth/google', (req, res, next) => {
    console.log('Google auth initial request received');
    
    // Add extensive logging of the request
    console.log('Google auth request headers:', {
      host: req.headers.host,
      referer: req.headers.referer,
      origin: req.headers.origin
    });
    
    passport.authenticate('google', { 
      scope: ['profile', 'email'],
      prompt: 'select_account', // Always show account selector
      accessType: 'online',
      // These options force Google to show the account selection screen every time
      // This prevents Google from remembering the last account and skipping the selection screen
      includeGrantedScopes: false,
      approvalPrompt: 'force'
    })(req, res, next);
  });

  app.get('/auth/google/callback', (req, res, next) => {
    console.log('Google auth callback received');
    
    // Log information about the request 
    console.log('Callback request headers:', {
      host: req.headers.host,
      referer: req.headers.referer
    });
    
    // Check for email-exists error case in query params - this indicates a known issue
    const emailExists = req.query.error === 'email-exists';
    if (emailExists) {
      const email = req.query.email || '(unknown)';
      console.log(`User attempted to sign in with Google using email ${email} that already exists in system`);
      return res.redirect('/login?error=email-exists&email=' + encodeURIComponent(String(email)));
    }
    
    passport.authenticate('google', { session: true }, (err, user, info) => {
      if (err) {
        console.error('Google auth callback error:', err);
        
        // Check for specific error about existing email account
        if (err.message && err.message.includes('existing account with your email')) {
          return res.redirect('/login?error=email-exists&msg=' + encodeURIComponent(err.message));
        }
        
        return res.redirect('/login?error=google-auth-failed&msg=' + encodeURIComponent(err.message));
      }
      
      if (!user) {
        console.error('Google auth callback: No user returned from Google');
        console.error('Info from Google:', info);
        return res.redirect('/login?error=google-auth-failed&reason=no-user');
      }
      
      console.log('Google user data received:', {
        id: user.id,
        username: user.username
      });
      
      // Manually log in the user
      req.login(user, (loginErr) => {
        if (loginErr) {
          console.error('Google auth session login error:', loginErr);
          return res.redirect('/login?error=session-error&msg=' + encodeURIComponent(loginErr.message));
        }
        
        // Continue with JWT token creation and cookie setting
        console.log('Google auth callback: User logged in successfully via session');
        
        // Check if authentication was successful
        if (!req.user) {
          console.error('Google auth callback: Session login successful but no user object in request');
          return res.redirect('/login?error=missing-user');
        }
        
        // Get the JWT sign function from JWT auth
        const jwt = require('jsonwebtoken');
        const JWT_SECRET = process.env.JWT_SECRET || process.env.REPL_ID || 'fishing-app-jwt-secret';
        
        // Create a JWT token with the user information
        const token = jwt.sign({ 
          id: req.user.id, 
          username: req.user.username,
          isAdmin: !!req.user.isAdmin
        }, JWT_SECRET, { 
          expiresIn: '7d' // Token expires in 7 days
        });
        
        // Set the token as a cookie for future requests
        res.cookie('token', token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        });
        
        console.log('Google authentication successful for user:', { 
          id: req.user.id, 
          username: req.user.username 
        });
        
        // Successful authentication, redirect to home or a success page
        res.redirect('/');
      });
    })(req, res, next);
  });
  
  console.log('Google authentication routes configured successfully');
  return true;
}