import passport from "passport";
import { IVerifyOptions, Strategy as LocalStrategy } from "passport-local";
import { Strategy as TikTokStrategy } from "passport-tiktok-auth";
import { type Express } from "express";
import session from "express-session";
import createMemoryStore from "memorystore";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { users, type User } from "@db/schema";
import { db } from "./db";
import { eq, or } from "drizzle-orm";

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

  // TikTok OAuth Strategy
  passport.use(
    new TikTokStrategy(
      {
        clientID: process.env.TIKTOK_CLIENT_ID || '',
        clientSecret: process.env.TIKTOK_CLIENT_SECRET || '',
        callbackURL: process.env.TIKTOK_CALLBACK_URL || 'http://localhost:5000/api/auth/tiktok/callback',
        passReqToCallback: true,
        scope: ['user.info.basic']
      },
      async (req, accessToken, refreshToken, profile, done) => {
        try {
          console.log('TikTok profile:', profile);
          
          // Check if user exists with this TikTok ID
          const [existingUser] = await db
            .select()
            .from(users)
            .where(
              // Look for users with matching tiktokId or matching email if available
              profile.id ? 
                or(
                  eq(users.tiktokId, profile.id),
                  profile.emails && profile.emails[0] ? eq(users.email, profile.emails[0].value) : undefined
                ) : 
                undefined
            )
            .limit(1);

          if (existingUser) {
            // Update user with TikTok data if needed
            if (!existingUser.tiktokId) {
              await db
                .update(users)
                .set({
                  tiktokId: profile.id,
                  // Update avatar if user doesn't have one
                  avatarUrl: existingUser.avatarUrl || (profile.photos && profile.photos[0] ? profile.photos[0].value : null),
                  // Set email as verified since it's verified by TikTok
                  emailVerified: true
                })
                .where(eq(users.id, existingUser.id));
            }

            return done(null, {
              id: existingUser.id,
              username: existingUser.username,
              email: existingUser.email,
              isAdmin: existingUser.isAdmin || false,
              avatarUrl: existingUser.avatarUrl || (profile.photos && profile.photos[0] ? profile.photos[0].value : null),
              emailVerified: true,
              verificationToken: null
            });
          }

          // Create new user
          const username = profile.username || 
            (profile.displayName ? profile.displayName.replace(/\s+/g, '_').toLowerCase() : `tiktok_${profile.id}`);
          const email = profile.emails && profile.emails[0] ? profile.emails[0].value : `${username}@tiktok.user`;
          
          // Check if username exists and make it unique if needed
          const [userWithSameUsername] = await db
            .select()
            .from(users)
            .where(eq(users.username, username))
            .limit(1);
          
          const finalUsername = userWithSameUsername ? 
            `${username}_${Math.floor(Math.random() * 10000)}` : username;

          const [newUser] = await db
            .insert(users)
            .values({
              username: finalUsername,
              email,
              password: randomBytes(32).toString('hex'), // Random password for OAuth users
              tiktokId: profile.id,
              avatarUrl: profile.photos && profile.photos[0] ? profile.photos[0].value : null,
              emailVerified: true, // Email is verified through TikTok
              verificationToken: null
            })
            .returning();

          return done(null, {
            id: newUser.id,
            username: newUser.username,
            email: newUser.email,
            isAdmin: newUser.isAdmin || false,
            avatarUrl: newUser.avatarUrl,
            emailVerified: true,
            verificationToken: null
          });
        } catch (error) {
          console.error('TikTok authentication error:', error);
          return done(error as Error);
        }
      }
    )
  );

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
        verificationToken: user.verificationToken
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
  app.get('/api/auth/tiktok', passport.authenticate('tiktok'));

  app.get('/api/auth/tiktok/callback',
    passport.authenticate('tiktok', { 
      failureRedirect: '/login',
      failureMessage: true
    }),
    (req, res) => {
      // Successful authentication, redirect home or to the original requested page
      const redirectTo = (req.session as any).returnTo || '/';
      delete (req.session as any).returnTo;
      res.redirect(redirectTo);
    }
  );
}