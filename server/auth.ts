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

const scryptAsync = promisify(scrypt);

// Simplified crypto implementation with detailed logging
const crypto = {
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
    }
  }
}

export function setupAuth(app: Express) {
  const MemoryStore = createMemoryStore(session);
  const sessionSettings: session.SessionOptions = {
    secret: process.env.REPL_ID || "fishing-app",
    resave: false,
    saveUninitialized: false,
    cookie: {},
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
  
  // Setup TikTok authentication
  passport.use(new TikTokStrategy({
    clientID: process.env.TIKTOK_CLIENT_ID!,
    clientSecret: process.env.TIKTOK_CLIENT_SECRET!,
    callbackURL: process.env.TIKTOK_CALLBACK_URL!,
    scope: ['user.info.basic'],
    sandbox: false // Disabled sandbox mode for production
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

      const [existingUser] = await db
        .select()
        .from(users)
        .where(eq(users.username, username))
        .limit(1);

      if (existingUser) {
        return res.status(400).send("Username already exists");
      }

      const hashedPassword = await crypto.hash(password);
      console.log('Creating new user with hash:', hashedPassword);

      const [newUser] = await db
        .insert(users)
        .values({
          username,
          password: hashedPassword,
          email,
          emailVerified: false,
          verificationToken: randomBytes(32).toString('hex')
        })
        .returning();

      // Auto-login is disabled until email is verified
      res.json({ message: "Registration successful. Please verify your email." });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/login", (req, res, next) => {
    console.log("Login request received:", {
      username: req.body.username,
      hasPassword: !!req.body.password
    });

    passport.authenticate("local", (err: any, user: Express.User | false, info: IVerifyOptions) => {
      if (err) {
        console.error("Authentication error:", err);
        return next(err);
      }

      if (!user) {
        console.log("Authentication failed:", info.message);
        return res.status(400).send(info.message ?? "Login failed");
      }

      req.logIn(user, (err) => {
        if (err) {
          console.error("Login error:", err);
          return next(err);
        }

        console.log("Login successful for user:", user.username);
        return res.json({ ok: true });
      });
    })(req, res, next);
  });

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
  
  // TikTok authentication routes
  app.get('/auth/tiktok', (req, res, next) => {
    // Store original URL to return to after authentication
    if (req.query.returnTo) {
      // Ensure returnTo doesn't cause a redirect loop
      const returnTo = req.query.returnTo as string;
      if (returnTo !== '/login') {
        // @ts-ignore - Adding custom property to session
        req.session.returnTo = returnTo;
      } else {
        // @ts-ignore - If returnTo is login, redirect to home
        req.session.returnTo = '/';
      }
    } else {
      // @ts-ignore - Default return path
      req.session.returnTo = '/';
    }
    
    // Add state parameter to prevent CSRF attacks and track redirects
    passport.authenticate('tiktok', {
      state: Math.random().toString(36).substring(2, 15),
    })(req, res, next);
  });
  
  app.get('/auth/tiktok/callback', 
    (req, res, next) => {
      passport.authenticate('tiktok', (err: any, user: any, info: any) => {
        if (err) {
          console.error('TikTok authentication error:', err);
          return res.redirect('/login?error=tiktok_auth_error');
        }
        
        if (!user) {
          console.error('TikTok authentication failed:', info);
          return res.redirect('/login?error=tiktok_auth_failed');
        }
        
        req.logIn(user, (loginErr) => {
          if (loginErr) {
            console.error('TikTok login error:', loginErr);
            return res.redirect('/login?error=login_error');
          }
          
          // Redirect to original URL or home
          // @ts-ignore - Accessing custom property
          const returnTo = req.session.returnTo || '/';
          // @ts-ignore - Deleting custom property
          delete req.session.returnTo;
          
          // Ensure we never redirect back to login page
          if (returnTo === '/login') {
            return res.redirect('/');
          }
          
          res.redirect(returnTo);
        });
      })(req, res, next);
    }
  );
  
  // API endpoint to check if the user has verified their TikTok account
  app.get('/api/auth/tiktok/status', (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ authenticated: false });
    }
    
    const user = req.user as Express.User;
    return res.json({
      authenticated: true,
      tiktokVerified: !!user.tiktokVerified,
      tiktokUsername: user.tiktokUsername || null
    });
  });
}