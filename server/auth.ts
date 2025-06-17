import passport from "passport";
import { IVerifyOptions, Strategy as LocalStrategy } from "passport-local";
import { type Express, Request } from "express";
import session from "express-session";
import createMemoryStore from "memorystore";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { users, type User } from "@db/schema";
import { db } from "@db";
import { eq, and, or, isNull } from "drizzle-orm";
import { Strategy as TikTokStrategy } from "passport-tiktok-auth";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as FacebookStrategy } from "passport-facebook";

const scryptAsync = promisify(scrypt);

// Simplified crypto implementation with detailed logging
export const crypto = {
  hash: async (password: string) => {
    const salt = randomBytes(16).toString('hex');
    const key = (await scryptAsync(password, salt, 32)) as Buffer;
    const hashedPassword = `${key.toString('hex')}.${salt}`;
    console.log('Generated hash:', {
      password,
      salt,
      hashedKey: key.toString('hex'),
      fullHash: hashedPassword
    });
    return hashedPassword;
  },

  verify: async (password: string, storedHash: string) => {
    console.log('Verifying password:', { 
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

declare global {
  namespace Express {
    interface User {
      id: number;
      username: string;
      email: string;
      isAdmin: boolean;
      avatarUrl?: string | null;
      emailVerified: boolean;
      verificationToken?: string | null;
      // TikTok related fields
      tiktokId?: string | null;
      tiktokUsername?: string | null;
      tiktokVerified?: boolean;
      // Google related fields 
      googleId?: string | null;
      googleProfileUrl?: string | null;
      // Facebook related fields
      facebookId?: string | null;
      facebookProfileUrl?: string | null;
    }
  }
}

export function setupAuth(app: Express) {
  const MemoryStore = createMemoryStore(session);
  const sessionSettings: session.SessionOptions = {
    secret: process.env.REPL_ID || "fishing-app",
    resave: true,
    saveUninitialized: true,
    cookie: {
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      secure: process.env.NODE_ENV === 'production'
    },
    store: new MemoryStore({
      checkPeriod: 86400000,
    }),
  };

  if (app.get("env") === "production") {
    app.set("trust proxy", 1);
    sessionSettings.cookie = {
      secure: true,
    };
  }

  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());
  
  // Setup TikTok authentication if credentials are available
  const hasTikTokConfig = Boolean(
    process.env.TIKTOK_CLIENT_ID && 
    process.env.TIKTOK_CLIENT_SECRET && 
    process.env.TIKTOK_CALLBACK_URL
  );
  
  // Setup Google authentication if credentials are available
  const hasGoogleConfig = Boolean(
    process.env.GOOGLE_CLIENT_ID && 
    process.env.GOOGLE_CLIENT_SECRET
  );
  
  // Setup Facebook authentication if credentials are available
  const hasFacebookConfig = Boolean(
    process.env.FACEBOOK_APP_ID && 
    process.env.FACEBOOK_APP_SECRET
  );
  
  // Configure Google OAuth strategy
  if (hasGoogleConfig) {
    console.log('Setting up Google authentication with available credentials');
    
    const callbackURL = process.env.NODE_ENV === 'production'
      ? `https://${process.env.REPL_SLUG}.replit.app/auth/google/callback`
      : 'http://localhost:5000/auth/google/callback';
    
    passport.use(new GoogleStrategy({
      clientID: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      callbackURL,
      scope: ['profile', 'email']
    }, async (accessToken, refreshToken, profile, done) => {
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
            // Link Google account to existing user
            await db
              .update(users)
              .set({
                googleId: profile.id,
                googleProfileUrl: profile._json.picture || null,
                avatarUrl: existingUserByEmail.avatarUrl || profile._json.picture || null,
                emailVerified: true // Auto-verify email for Google accounts
              })
              .where(eq(users.id, existingUserByEmail.id));
              
            const [updatedUser] = await db
              .select()
              .from(users)
              .where(eq(users.id, existingUserByEmail.id))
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
        
        const [newUser] = await db
          .insert(users)
          .values({
            username,
            password: hashedPassword,
            email: profile.emails?.[0]?.value || `${username}@google.placeholder.com`,
            googleId: profile.id,
            googleProfileUrl: profile._json.picture || null,
            avatarUrl: profile._json.picture || null,
            emailVerified: true // Auto-verify for Google logins
          })
          .returning();
          
        return done(null, {
          id: newUser.id,
          username: newUser.username,
          email: newUser.email,
          isAdmin: newUser.isAdmin || false,
          avatarUrl: newUser.avatarUrl,
          emailVerified: newUser.emailVerified,
          googleId: newUser.googleId,
          googleProfileUrl: newUser.googleProfileUrl
        });
      } catch (err) {
        console.error('Google authentication error:', err);
        return done(err);
      }
    }));
  } else {
    console.log('Google authentication credentials not available - Google auth disabled');
  }
  
  // Configure Facebook OAuth strategy
  if (hasFacebookConfig) {
    console.log('Setting up Facebook authentication with available credentials');
    
    const callbackURL = process.env.NODE_ENV === 'production'
      ? `https://${process.env.REPL_SLUG}.replit.app/auth/facebook/callback`
      : 'http://localhost:5000/auth/facebook/callback';
    
    passport.use(new FacebookStrategy({
      clientID: process.env.FACEBOOK_APP_ID!,
      clientSecret: process.env.FACEBOOK_APP_SECRET!,
      callbackURL,
      profileFields: ['id', 'displayName', 'email', 'photos']
    }, async (accessToken, refreshToken, profile, done) => {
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
        
        // Check if user exists with the same email
        if (profile.emails && profile.emails[0]?.value) {
          const [existingUserByEmail] = await db
            .select()
            .from(users)
            .where(eq(users.email, profile.emails[0].value))
            .limit(1);
            
          if (existingUserByEmail) {
            // Link Facebook account to existing user
            const profilePicture = profile.photos && profile.photos[0] ? profile.photos[0].value : null;
            
            await db
              .update(users)
              .set({
                facebookId: profile.id,
                facebookProfileUrl: profilePicture,
                avatarUrl: existingUserByEmail.avatarUrl || profilePicture,
                emailVerified: true // Auto-verify email for Facebook accounts
              })
              .where(eq(users.id, existingUserByEmail.id));
              
            const [updatedUser] = await db
              .select()
              .from(users)
              .where(eq(users.id, existingUserByEmail.id))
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
        
        const [newUser] = await db
          .insert(users)
          .values({
            username,
            password: hashedPassword,
            email: profile.emails?.[0]?.value || `${username}@facebook.placeholder.com`,
            facebookId: profile.id,
            facebookProfileUrl: profilePicture,
            avatarUrl: profilePicture,
            emailVerified: true // Auto-verify for Facebook logins
          })
          .returning();
          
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
    }));
  } else {
    console.log('Facebook authentication credentials not available - Facebook auth disabled');
  }
  
  if (hasTikTokConfig) {
    console.log('Setting up TikTok authentication with available credentials');
    passport.use(new TikTokStrategy({
      clientID: process.env.TIKTOK_CLIENT_ID!,
      clientSecret: process.env.TIKTOK_CLIENT_SECRET!,
      callbackURL: process.env.TIKTOK_CALLBACK_URL!,
      scope: ['user.info.basic']
    }, async (accessToken: string, refreshToken: string, profile: any, done: any) => {
    try {
      console.log('TikTok authentication successful, profile:', profile);
      
      // Check if the user already exists by TikTok ID
      const [existingUserByTikTokId] = await db
        .select()
        .from(users)
        .where(eq(users.tiktokId, profile.id))
        .limit(1);
        
      if (existingUserByTikTokId) {
        // User exists, update their TikTok information
        await db
          .update(users)
          .set({
            tiktokAccessToken: accessToken,
            tiktokRefreshToken: refreshToken,
            tiktokUsername: profile.username,
            tiktokProfileUrl: profile.profileUrl || null,
            tiktokVerified: true
          })
          .where(eq(users.id, existingUserByTikTokId.id));
          
        const [updatedUser] = await db
          .select()
          .from(users)
          .where(eq(users.id, existingUserByTikTokId.id))
          .limit(1);
          
        return done(null, {
          id: updatedUser.id,
          username: updatedUser.username,
          email: updatedUser.email,
          isAdmin: updatedUser.isAdmin || false,
          avatarUrl: updatedUser.avatarUrl,
          emailVerified: updatedUser.emailVerified,
          tiktokId: updatedUser.tiktokId,
          tiktokUsername: updatedUser.tiktokUsername,
          tiktokVerified: updatedUser.tiktokVerified
        });
      }
      
      // Check if user exists with the same email
      if (profile.email) {
        const [existingUserByEmail] = await db
          .select()
          .from(users)
          .where(eq(users.email, profile.email))
          .limit(1);
          
        if (existingUserByEmail) {
          // Link TikTok account to existing user
          await db
            .update(users)
            .set({
              tiktokId: profile.id,
              tiktokAccessToken: accessToken,
              tiktokRefreshToken: refreshToken,
              tiktokUsername: profile.username,
              tiktokProfileUrl: profile.profileUrl || null,
              tiktokVerified: true
            })
            .where(eq(users.id, existingUserByEmail.id));
            
          const [updatedUser] = await db
            .select()
            .from(users)
            .where(eq(users.id, existingUserByEmail.id))
            .limit(1);
            
          return done(null, {
            id: updatedUser.id,
            username: updatedUser.username,
            email: updatedUser.email,
            isAdmin: updatedUser.isAdmin || false,
            avatarUrl: updatedUser.avatarUrl || profile.profilePicture,
            emailVerified: updatedUser.emailVerified,
            tiktokId: updatedUser.tiktokId,
            tiktokUsername: updatedUser.tiktokUsername,
            tiktokVerified: updatedUser.tiktokVerified
          });
        }
      }
      
      // Create a new user if they don't exist
      const username = profile.username || `tiktok_${profile.id}`;
      
      // Generate a random password for the new user
      const generatedPassword = randomBytes(16).toString('hex');
      const hashedPassword = await crypto.hash(generatedPassword);
      
      const [newUser] = await db
        .insert(users)
        .values({
          username,
          password: hashedPassword,
          email: profile.email || `${username}@tiktok.placeholder.com`,
          tiktokId: profile.id,
          tiktokUsername: profile.username,
          tiktokAccessToken: accessToken,
          tiktokRefreshToken: refreshToken,
          tiktokProfileUrl: profile.profileUrl || null,
          tiktokVerified: true,
          avatarUrl: profile.avatarLarger || profile.avatarMedium || profile.avatarThumb,
          emailVerified: true // Auto-verify for social logins
        })
        .returning();
        
      return done(null, {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        isAdmin: newUser.isAdmin || false,
        avatarUrl: newUser.avatarUrl,
        emailVerified: newUser.emailVerified,
        tiktokId: newUser.tiktokId,
        tiktokUsername: newUser.tiktokUsername,
        tiktokVerified: newUser.tiktokVerified
      });
    } catch (err) {
      console.error('TikTok authentication error:', err);
      return done(err);
    }
  }));
  } else {
    console.log('TikTok authentication credentials not available - TikTok auth disabled');
  }

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        console.log(`Login attempt for user: ${username}`);

        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.username, username))
          .limit(1);

        if (!user) {
          console.log('User not found:', username);
          return done(null, false, { message: "Incorrect username or password." });
        }

        try {
          console.log('Found user, verifying password...');
          const isValid = await crypto.verify(password, user.password);
          console.log('Password verification result:', isValid);

          if (!isValid) {
            return done(null, false, { message: "Incorrect username or password." });
          }

          // Check if email is verified - only if user exists and password is valid
          if (!user.emailVerified) {
            return done(null, false, { message: "Please verify your email before logging in." });
          }

          return done(null, {
            id: user.id,
            username: user.username,
            email: user.email,
            isAdmin: user.isAdmin || false,
            avatarUrl: user.avatarUrl,
            emailVerified: user.emailVerified,
            verificationToken: user.verificationToken
          });
        } catch (error) {
          console.error('Password verification error:', error);
          return done(error);
        }
      } catch (err) {
        console.error('Authentication error:', err);
        return done(err);
      }
    })
  );

  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: number, done) => {
    try {
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, id))
        .limit(1);

      if (!user) {
        return done(null, false);
      }

      done(null, {
        id: user.id,
        username: user.username,
        email: user.email,
        isAdmin: user.isAdmin || false,
        avatarUrl: user.avatarUrl,
        emailVerified: user.emailVerified,
        verificationToken: user.verificationToken,
        // Include TikTok fields
        tiktokId: user.tiktokId,
        tiktokUsername: user.tiktokUsername,
        tiktokVerified: user.tiktokVerified
      });
    } catch (err) {
      done(err);
    }
  });

  app.post("/api/register", async (req, res, next) => {
    try {
      const { username, password, email } = req.body;

      if (!username || !password || !email) {
        return res.status(400).send("Missing required fields");
      }

      // Check for existing username
      const [existingUserByUsername] = await db
        .select()
        .from(users)
        .where(eq(users.username, username))
        .limit(1);

      if (existingUserByUsername) {
        return res.status(400).json({ error: "Username already exists" });
      }

      // Check for existing email
      const [existingUserByEmail] = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
      
      if (existingUserByEmail) {
        return res.status(400).json({ error: "Email already registered" });
      }

      const hashedPassword = await crypto.hash(password);
      const verificationToken = randomBytes(32).toString('hex');
      
      const [newUser] = await db
        .insert(users)
        .values({
          username,
          password: hashedPassword,
          email,
          emailVerified: false,
          verificationToken
        })
        .returning();

      // Import and use the email service
      const EmailService = (await import('./utils/email-service')).default;
      
      // Attempt to send verification email
      const emailSent = await EmailService.sendVerificationEmail({
        email,
        username,
        verificationToken
      });

      // Log verification info regardless of email sending success
      console.log(
        `User registered: ${username}, Email: ${email}, Verification URL: /verify-email?token=${verificationToken}`,
      );

      // Auto-login is disabled until email is verified
      res.json({ 
        message: emailSent 
          ? "Registration successful. Please check your email to verify your account." 
          : "Registration successful. Please verify your email. If you didn't receive an email, contact support.",
        emailSent
      });
    } catch (error) {
      console.error("Error during registration:", error);
      next(error);
    }
  });

  // DISABLED: Using JWT authentication instead
  // app.post("/api/login", (req, res, next) => {
  //   console.log("Login request received:", {
  //     username: req.body.username,
  //     hasPassword: !!req.body.password
  //   });

  //   passport.authenticate("local", (err: any, user: Express.User | false, info: IVerifyOptions) => {
  //     if (err) {
  //       console.error("Authentication error:", err);
  //       return res.status(500).json({ error: "Authentication error", message: err.message });
  //     }

  //     if (!user) {
  //       console.log("Authentication failed:", info.message);
  //       return res.status(401).json({ error: "Authentication failed", message: info.message ?? "Invalid credentials" });
  //     }

  //     req.logIn(user, (err) => {
  //       if (err) {
  //         console.error("Login error:", err);
  //         return res.status(500).json({ error: "Login error", message: err.message });
  //       }

  //       console.log("Login successful for user:", user.username);
  //       return res.json({ 
  //         ok: true,
  //         user: {
  //           id: user.id,
  //           username: user.username,
  //           email: user.email,
  //           isAdmin: user.isAdmin,
  //           avatarUrl: user.avatarUrl
  //         }
  //       });
  //     });
  //   })(req, res, next);
  // });

  app.post("/api/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).send("Logout failed");
      }
      res.json({ ok: true });
    });
  });

  app.get("/api/user", (req, res) => {
    if (req.isAuthenticated()) {
      return res.json(req.user);
    }
    // Return guest user object when not authenticated
    return res.json({
      id: -1,
      username: 'guest',
      isAdmin: false,
      role: 'guest',
      emailVerified: false
    });
  });
  
  // TikTok authentication routes - only add if TikTok is configured
  if (hasTikTokConfig) {
    console.log('Setting up TikTok authentication routes');
    
    app.get('/auth/tiktok', passport.authenticate('tiktok'));
    
    app.get('/auth/tiktok/callback', 
      passport.authenticate('tiktok', { 
        failureRedirect: '/login',
        failureMessage: true
      }),
      (req, res) => {
        // Successful authentication, redirect home
        res.redirect('/');
      }
    );
  } else {
    console.log('TikTok authentication not configured - routes not added');
    
    // Add fallback routes for TikTok authentication that return a meaningful error
    app.get('/auth/tiktok', (req, res) => {
      res.status(503).json({
        error: 'TikTok authentication not configured',
        message: 'The TikTok authentication service is not configured on this server'
      });
    });
    
    app.get('/auth/tiktok/callback', (req, res) => {
      res.redirect('/login?error=tiktok_not_configured');
    });
  }
  
  // API endpoint to check if the user has verified their TikTok account
  app.get('/api/auth/tiktok/status', (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ authenticated: false });
    }
    
    const user = req.user as Express.User;
    return res.json({
      authenticated: true,
      tiktokVerified: !!user.tiktokVerified,
      tiktokUsername: user.tiktokUsername || null,
      tiktokConfigured: hasTikTokConfig
    });
  });
  
  // Google authentication routes - only add if Google is configured
  if (hasGoogleConfig) {
    console.log('Setting up Google authentication routes');
    
    app.get('/auth/google', passport.authenticate('google', { 
      scope: ['profile', 'email']
    }));
    
    app.get('/auth/google/callback', 
      passport.authenticate('google', { 
        failureRedirect: '/login',
        failureMessage: true
      }),
      (req, res) => {
        // Successful authentication, redirect home
        res.redirect('/');
      }
    );
  } else {
    console.log('Google authentication not configured - routes not added');
    
    // Add fallback routes for Google authentication that return a meaningful error
    app.get('/auth/google', (req, res) => {
      res.status(503).json({
        error: 'Google authentication not configured',
        message: 'The Google authentication service is not configured on this server'
      });
    });
    
    app.get('/auth/google/callback', (req, res) => {
      res.redirect('/login?error=google_not_configured');
    });
  }
  
  // API endpoint to check if the user has a connected Google account
  app.get('/api/auth/google/status', (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ authenticated: false });
    }
    
    const user = req.user as Express.User;
    return res.json({
      authenticated: true,
      googleConnected: !!user.googleId,
      googleProfileUrl: user.googleProfileUrl || null,
      googleConfigured: hasGoogleConfig
    });
  });
}