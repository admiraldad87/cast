import passport from "passport";
import { IVerifyOptions, Strategy as LocalStrategy } from "passport-local";
import { type Express } from "express";
import session from "express-session";
import createMemoryStore from "memorystore";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { users, type User } from "@db/schema";
import { db } from "@db";
import { eq } from "drizzle-orm";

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
      is_admin: boolean;
      avatar_url?: string | null;
      email_verified: boolean;
      verification_token?: string | null;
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

        console.log('Found user object:', {
          id: user.id,
          username: user.username,
          email_verified: user.email_verified,
          properties: Object.keys(user)
        });

        // Check if email is verified before validating password
        if (!user.email_verified) {
          console.log('User email not verified:', username);
          return done(null, false, { message: "Please verify your email before logging in." });
        }

        try {
          console.log('Found user, verifying password...');
          const isValid = await crypto.verify(password, user.password);
          console.log('Password verification result:', isValid);

          if (!isValid) {
            return done(null, false, { message: "Incorrect username or password." });
          }

          return done(null, {
            id: user.id,
            username: user.username,
            email: user.email,
            is_admin: user.is_admin || false,
            avatar_url: user.avatar_url,
            email_verified: user.email_verified,
            verification_token: user.verification_token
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
        is_admin: user.is_admin || false,
        avatar_url: user.avatar_url,
        email_verified: user.email_verified,
        verification_token: user.verification_token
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
          email_verified: false,
          verification_token: randomBytes(32).toString('hex')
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
      // Convert database snake_case to camelCase for frontend consistency
      const user = req.user;
      return res.json({
        id: user.id,
        username: user.username,
        email: user.email,
        isAdmin: user.is_admin || false,
        avatarUrl: user.avatar_url,
        emailVerified: user.email_verified,
        verificationToken: user.verification_token
      });
    }
    // Return guest user object when not authenticated - keep in camelCase for frontend
    return res.json({
      id: -1,
      username: 'guest',
      isAdmin: false,
      emailVerified: false
    });
  });
}