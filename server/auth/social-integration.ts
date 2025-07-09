import { Express } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { db } from '../../db/index.js';
import { users } from '../../db/schema.js';
import { eq, or } from 'drizzle-orm';

interface PendingIntegration {
  socialId: string;
  provider: 'facebook' | 'tiktok';
  displayName: string;
  photoUrl?: string;
  email?: string;
  profileUrl?: string;
  timestamp: number;
}

// Store pending integrations in memory (in production, use Redis)
const pendingIntegrations = new Map<string, PendingIntegration>();
const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes

export function setupSocialIntegration(app: Express) {
  try {
    // Check for pending social integration
    app.get('/api/auth/social/pending-integration', (req, res) => {
      const sessionId = req.sessionID;
      const pending = pendingIntegrations.get(sessionId);
      
      if (!pending || Date.now() - pending.timestamp > SESSION_TIMEOUT) {
        pendingIntegrations.delete(sessionId);
        return res.json({ requiresIntegration: false });
      }
      
      return res.json({
        requiresIntegration: true,
        provider: pending.provider,
        socialId: pending.socialId,
        displayName: pending.displayName,
        photoUrl: pending.photoUrl,
        email: pending.email
      });
    });

    // Store pending integration (called from Facebook/TikTok auth handlers)
    app.post('/api/auth/social/store-pending', (req, res) => {
      const { socialId, provider, displayName, photoUrl, email, profileUrl } = req.body;
      const sessionId = req.sessionID;
      
      pendingIntegrations.set(sessionId, {
        socialId,
        provider,
        displayName,
        photoUrl,
        email,
        profileUrl,
        timestamp: Date.now()
      });
      
      res.json({ success: true });
    });

    // Integrate social account with existing user
    app.post('/api/auth/social/integrate', async (req, res) => {
      try {
        const { email, password } = req.body;
        const sessionId = req.sessionID;
        const pending = pendingIntegrations.get(sessionId);
        
        if (!pending || Date.now() - pending.timestamp > SESSION_TIMEOUT) {
          pendingIntegrations.delete(sessionId);
          return res.status(400).json({ message: 'Integration session expired. Please try again.' });
        }
        
        // Find user by email
        const existingUsers = await db
          .select()
          .from(users)
          .where(eq(users.email, email))
          .limit(1);
          
        if (existingUsers.length === 0) {
          return res.status(404).json({ message: 'No account found with this email address.' });
        }
        
        const user = existingUsers[0];
        
        // Verify password
        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) {
          return res.status(401).json({ message: 'Invalid password.' });
        }
        
        // Check if social account is already linked to another user
        const existingSocialUsers = await db
          .select()
          .from(users)
          .where(pending.provider === 'facebook' ? eq(users.facebookId, pending.socialId) : eq(users.tiktokId, pending.socialId))
          .limit(1);
          
        if (existingSocialUsers.length > 0 && existingSocialUsers[0].id !== user.id) {
          return res.status(409).json({ 
            message: `This ${pending.provider} account is already linked to another OurCasts account.` 
          });
        }
        
        // Update user with social account information
        const updateData: any = pending.provider === 'facebook' 
          ? {
              facebookId: pending.socialId,
              facebookProfileUrl: pending.profileUrl || pending.photoUrl,
              avatarUrl: user.avatarUrl || pending.photoUrl
            }
          : {
              tiktokId: pending.socialId,
              tiktokProfileUrl: pending.profileUrl || pending.photoUrl,
              avatarUrl: user.avatarUrl || pending.photoUrl
            };
        
        await db
          .update(users)
          .set(updateData)
          .where(eq(users.id, user.id));
          
        // Clean up pending integration
        pendingIntegrations.delete(sessionId);
        
        // Create JWT token
        const JWT_SECRET = process.env.JWT_SECRET || process.env.REPL_ID || 'fallback-secret';
        const token = jwt.sign(
          { 
            id: user.id, 
            username: user.username,
            isAdmin: user.isAdmin || false
          },
          JWT_SECRET,
          { expiresIn: '24h' }
        );
        
        // Set JWT cookie
        res.cookie('token', token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          maxAge: 24 * 60 * 60 * 1000, // 24 hours
          sameSite: 'lax'
        });
        
        console.log(`Social Integration: Successfully linked ${pending.provider} account to user ${user.username}`);
        
        res.json({ 
          success: true, 
          message: `${pending.provider} account successfully linked!`,
          user: {
            id: user.id,
            username: user.username,
            email: user.email,
            isAdmin: user.isAdmin || false
          }
        });
        
      } catch (error) {
        console.error('Social integration error:', error);
        res.status(500).json({ message: 'Internal server error during integration.' });
      }
    });

    // Cancel pending integration
    app.post('/api/auth/social/cancel-integration', (req, res) => {
      const sessionId = req.sessionID;
      pendingIntegrations.delete(sessionId);
      res.json({ success: true });
    });

    // Create new account with social login
    app.post('/api/auth/social/create-account', async (req, res) => {
      try {
        const { username, email, password } = req.body;
        const sessionId = req.sessionID;
        const pending = pendingIntegrations.get(sessionId);
        
        if (!pending || Date.now() - pending.timestamp > SESSION_TIMEOUT) {
          pendingIntegrations.delete(sessionId);
          return res.status(400).json({ message: 'Registration session expired. Please try again.' });
        }
        
        // Check if email or username already exists
        const existingUsers = await db
          .select()
          .from(users)
          .where(or(eq(users.email, email), eq(users.username, username)))
          .limit(1);
          
        if (existingUsers.length > 0) {
          const existing = existingUsers[0];
          if (existing.email === email) {
            return res.status(409).json({ message: 'An account with this email already exists.' });
          }
          if (existing.username === username) {
            return res.status(409).json({ message: 'This username is already taken.' });
          }
        }
        
        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Create new user with social account linked
        const newUserData: any = {
          username,
          email,
          password: hashedPassword,
          email_verified: true, // Auto-verify since they're using social login
          [`${pending.provider}_id`]: pending.socialId,
          [`${pending.provider}_profile_url`]: pending.profileUrl || pending.photoUrl
        };
        
        const newUsers = await db
          .insert(users)
          .values(newUserData)
          .returning();
          
        const newUser = newUsers[0];
        
        // Clean up pending integration
        pendingIntegrations.delete(sessionId);
        
        // Create JWT token
        const JWT_SECRET = process.env.JWT_SECRET || process.env.REPL_ID || 'fallback-secret';
        const token = jwt.sign(
          { 
            id: newUser.id, 
            username: newUser.username,
            isAdmin: newUser.isAdmin || false
          },
          JWT_SECRET,
          { expiresIn: '24h' }
        );
        
        // Set JWT cookie
        res.cookie('token', token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          maxAge: 24 * 60 * 60 * 1000, // 24 hours
          sameSite: 'lax'
        });
        
        console.log(`Social Registration: Created new account for ${newUser.username} with ${pending.provider} integration`);
        
        res.json({ 
          success: true, 
          message: `Account created successfully with ${pending.provider} integration!`,
          user: {
            id: newUser.id,
            username: newUser.username,
            email: newUser.email,
            isAdmin: newUser.isAdmin || false
          }
        });
        
      } catch (error) {
        console.error('Social account creation error:', error);
        res.status(500).json({ message: 'Internal server error during account creation.' });
      }
    });

    console.log('Social Integration: API endpoints configured successfully');
    return true;
    
  } catch (error) {
    console.error('Error setting up social integration:', error);
    return false;
  }
}

// Helper function to check if user exists and trigger appropriate flow
export async function handleSocialAuthCallback(
  socialId: string, 
  provider: 'facebook' | 'tiktok',
  profile: any,
  sessionId: string
): Promise<{ action: 'login' | 'integrate' | 'register', user?: any }> {
  
  try {
    console.log('🔍 SOCIAL AUTH HANDLER DEBUG - START');
    console.log(`Social Auth: Processing ${provider} callback for ID: ${socialId}`);
    console.log('Social Auth: Session ID:', sessionId);
    console.log('Social Auth: Profile data:', JSON.stringify(profile, null, 2));
    
    // Check if user exists with this social ID (using correct column names)
    console.log(`Social Auth: Checking for existing ${provider} user with ID: ${socialId}`);
    const existingSocialUsers = await db
      .select()
      .from(users)
      .where(provider === 'facebook' ? eq(users.facebookId, socialId) : eq(users.tiktokId, socialId))
      .limit(1);
      
    console.log(`Social Auth: Found ${existingSocialUsers.length} existing ${provider} users`);
    if (existingSocialUsers.length > 0) {
      // User exists and has this social account linked - direct login
      console.log(`✅ Social Auth: Found existing user with ${provider} ID`);
      console.log('Social Auth: User details:', JSON.stringify(existingSocialUsers[0], null, 2));
      console.log('🔍 SOCIAL AUTH HANDLER DEBUG - LOGIN END');
      return { action: 'login', user: existingSocialUsers[0] };
    }
    
    // Check if user exists with same email
    const email = profile.emails?.[0]?.value || profile.email;
    console.log(`Social Auth: Checking for email match: ${email ? email : 'No email available'}`);
    console.log('Social Auth: Email sources checked:', {
      'profile.emails[0].value': profile.emails?.[0]?.value,
      'profile.email': profile.email
    });
    console.log('Social Auth: Additional profile data:', {
      'first_name': profile.name?.givenName,
      'last_name': profile.name?.familyName,
      'location': profile.location?.name
    });
    
    if (email) {
      console.log(`Social Auth: Searching for existing user with email: ${email}`);
      const existingEmailUsers = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
        
      console.log(`Social Auth: Found ${existingEmailUsers.length} users with email ${email}`);
      if (existingEmailUsers.length > 0) {
        // User exists with this email but no social account linked - integration flow
        console.log(`✅ Social Auth: Found existing user with email ${email}, requiring integration`);
        console.log('Social Auth: Existing user details:', JSON.stringify(existingEmailUsers[0], null, 2));
        
        const pendingData = {
          socialId,
          provider,
          displayName: profile.displayName || profile.name || 'Social User',
          firstName: profile.name?.givenName || '',
          lastName: profile.name?.familyName || '',
          photoUrl: profile.photos?.[0]?.value || profile.profileImageUrl,
          email,
          location: profile.location?.name || '',
          profileUrl: profile.profileUrl,
          timestamp: Date.now()
        };
        
        console.log('Social Auth: Storing pending integration:', JSON.stringify(pendingData, null, 2));
        pendingIntegrations.set(sessionId, pendingData);
        
        console.log('🔍 SOCIAL AUTH HANDLER DEBUG - INTEGRATE END');
        return { action: 'integrate' };
      }
    } else {
      console.log('🚨 Social Auth: No email found in profile - proceeding with registration flow');
      console.log('🚨 Social Auth: This is expected for Facebook public_profile scope');
    }
    
    // No existing user - registration flow
    console.log(`Social Auth: No existing user found, storing for registration`);
    const pendingData = {
      socialId,
      provider,
      displayName: profile.displayName || profile.name || 'Social User',
      firstName: profile.name?.givenName || '',
      lastName: profile.name?.familyName || '',
      photoUrl: profile.photos?.[0]?.value || profile.profileImageUrl,
      email: email || null, // Explicitly set to null if no email
      location: profile.location?.name || '',
      profileUrl: profile.profileUrl,
      timestamp: Date.now()
    };
    
    console.log('Social Auth: Storing pending registration:', JSON.stringify(pendingData, null, 2));
    console.log('Social Auth: Setting session data for sessionId:', sessionId);
    pendingIntegrations.set(sessionId, pendingData);
    
    // Verify the data was stored
    const storedData = pendingIntegrations.get(sessionId);
    console.log('Social Auth: Verification - stored data retrieved:', !!storedData);
    
    console.log('🔍 SOCIAL AUTH HANDLER DEBUG - REGISTER END');
    return { action: 'register' };
    
  } catch (error) {
    console.error('🚨 Error in handleSocialAuthCallback:', error);
    console.error('🚨 Error type:', typeof error);
    console.error('🚨 Error message:', error.message);
    console.error('🚨 Error stack:', error.stack);
    console.error('🔍 SOCIAL AUTH HANDLER DEBUG - ERROR END');
    throw error;
  }
}