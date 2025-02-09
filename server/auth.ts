import passport from "passport";
import { IVerifyOptions, Strategy as LocalStrategy } from "passport-local";
import { type Express } from "express";
import session from "express-session";
import createMemoryStore from "memorystore";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { users, type User } from "@db/schema";
import { sql } from "drizzle-orm";
import { db } from "@db";
import { eq, and } from "drizzle-orm";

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
      isCreator: boolean; // Added for creator role
      avatarUrl?: string | null;
      emailVerified: boolean;
      verificationToken?: string | null;
    }
  }
}

async function checkPermission(permission: string) {
  return async (req: Express.Request, res: Express.Response, next: Express.NextFunction) => {
    if (!req.user) {
      return res.status(403).send("Forbidden - Not authenticated");
    }

    const role = req.user.isAdmin ? 'admin' : req.user.isCreator ? 'creator' : 'registered'; // Assuming 'registered' as default

    const hasPermission = await db.query.rolePermissions.findFirst({
      where: and(
        eq(rolePermissions.role, role),
        eq(rolePermissions.permissionId, sql`SELECT id FROM permissions WHERE name = ${permission}`)
      ),
      with: {
        permission: true
      }
    });

    if (!hasPermission) {
      return res.status(403).send("Forbidden - Not authorized");
    }

    next();
  };
}

const requireAdmin = checkPermission('admin.access');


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
            isCreator: user.isCreator || false, // Added for creator role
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
        isCreator: user.isCreator || false, // Added for creator role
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
      const { username, password, email, isCreator } = req.body; // Added isCreator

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
          verificationToken: randomBytes(32).toString('hex'),
          isCreator: isCreator || false // Added isCreator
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

  app.get("/api/user", requireAdmin, (req, res) => { // Added permission middleware
    if (req.isAuthenticated()) {
      return res.json(req.user);
    }
    res.status(401).send("Not logged in");
  });
}