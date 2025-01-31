import type { Express } from "express";
import { type Server } from "http";
import { createServer, type Server as HTTPServer} from "http";
import { db } from "@db";
import {
  casts,
  creators,
  categories,
  comments,
  collections,
  collectionItems,
  users,
} from "@db/schema";
import { eq, and, ne, like, sql } from "drizzle-orm";
import { setupAuth } from "./auth";
import multer from "multer";
import { randomBytes } from "crypto";
import path from "path";
import fs from "fs/promises";
import express from "express";
import crypto from "crypto";

// Add type for req.user
declare global {
  namespace Express {
    interface User {
      id: number;
      username: string;
      email: string;
      isAdmin: boolean;
      avatarUrl?: string;
      emailVerified?: boolean;
      verificationToken?: string;
    }
  }
}

// Configure multer for handling file uploads
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (_req, file, cb) => {
    const uniqueSuffix = randomBytes(16).toString("hex");
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      cb(new Error("Only images are allowed"));
      return;
    }
    cb(null, true);
  },
});

// Ensure uploads directory exists
fs.mkdir("uploads", { recursive: true }).catch((err) => {
  if (err.code !== "EEXIST") {
    console.error("Failed to create uploads directory:", err);
  }
});

export function registerRoutes(app: Express): void {
  setupAuth(app);

  // Collection routes
  app.get("/api/collections", async (req, res) => {
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const userCollections = await db.query.collections.findMany({
        where: eq(collections.userId, req.user.id),
        with: {
          items: {
            with: {
              cast: true,
            },
          },
        },
        orderBy: (collections, { desc }) => [desc(collections.updatedAt)],
      });

      res.json(userCollections);
    } catch (error) {
      console.error("Error fetching collections:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.post("/api/collections", async (req, res) => {
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const [collection] = await db
        .insert(collections)
        .values({
          ...req.body,
          userId: req.user.id,
        })
        .returning();

      res.json(collection);
    } catch (error) {
      console.error("Error creating collection:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.post("/api/collections/:collectionId/items", async (req, res) => {
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const collectionId = parseInt(req.params.collectionId);
      if (isNaN(collectionId)) {
        return res.status(400).send("Invalid collection ID");
      }

      const castId = parseInt(req.body.castId);
      if (isNaN(castId)) {
        return res.status(400).send("Invalid cast ID");
      }

      // Verify the collection belongs to the user
      const [collection] = await db
        .select()
        .from(collections)
        .where(
          and(
            eq(collections.id, collectionId),
            eq(collections.userId, req.user.id),
          ),
        )
        .limit(1);

      if (!collection) {
        return res.status(403).send("Forbidden");
      }

      // Check if the item is already in the collection
      const [existingItem] = await db
        .select()
        .from(collectionItems)
        .where(
          and(
            eq(collectionItems.collectionId, collectionId),
            eq(collectionItems.castId, castId),
          ),
        )
        .limit(1);

      if (existingItem) {
        return res.status(400).send("Item already in collection");
      }

      const [item] = await db
        .insert(collectionItems)
        .values({
          collectionId,
          castId,
        })
        .returning();

      // Update the collection's updatedAt timestamp
      await db
        .update(collections)
        .set({ updatedAt: new Date() })
        .where(eq(collections.id, collectionId));

      res.json(item);
    } catch (error) {
      console.error("Error adding item to collection:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.get("/api/categories", async (_req, res) => {
    const allCategories = await db.query.categories.findMany({
      orderBy: (categories, { asc }) => [asc(categories.name)],
    });
    res.json(allCategories);
  });

  app.get("/api/casts", async (_req, res) => {
    const allCasts = await db.query.casts.findMany({
      with: {
        creator: true,
        category: true,
      },
      orderBy: (casts, { desc }) => [desc(casts.createdAt)],
    });
    res.json(allCasts);
  });

  app.post("/api/casts", async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    const cast = await db
      .insert(casts)
      .values({
        ...req.body,
        userId: req.user.id,
      })
      .returning();

    res.json(cast[0]);
  });

  app.post("/api/casts/:id/like", async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    const [cast] = await db
      .select()
      .from(casts)
      .where(eq(casts.id, parseInt(req.params.id)))
      .limit(1);

    if (!cast) {
      return res.status(404).send("Cast not found");
    }

    const [updatedCast] = await db
      .update(casts)
      .set({ likes: (cast.likes || 0) + 1 })
      .where(eq(casts.id, cast.id))
      .returning();

    res.json(updatedCast);
  });

  app.get("/api/creators/stats", async (_req, res) => {
    try {
      // Get all casts with their creator IDs
      const allCasts = await db.query.casts.findMany({
        with: {
          creator: true,
        },
      });

      // Aggregate stats for each creator
      const stats = allCasts.reduce(
        (acc, cast) => {
          if (!cast.creatorId) return acc;

          if (!acc[cast.creatorId]) {
            acc[cast.creatorId] = { totalCasts: 0, totalLikes: 0 };
          }

          acc[cast.creatorId].totalCasts++;
          acc[cast.creatorId].totalLikes += cast.likes || 0;
          return acc;
        },
        {} as Record<number, { totalCasts: number; totalLikes: number }>,
      );

      res.json(stats);
    } catch (error) {
      console.error("Error fetching creator stats:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.get("/api/health", async (_req, res) => {
    try {
      const isConnected = await checkDatabaseConnection();
      res.json({ database: isConnected ? "connected" : "disconnected" });
    } catch (error) {
      console.error("Database health check error:", error);
      res.status(500).json({ database: "error", message: error.message });
    }
  });

  app.get("/api/creators", async (_req, res) => {
    try {
      const allCreators = await db.query.creators.findMany({
        orderBy: (creators, { desc }) => [desc(creators.createdAt)],
      });
      res.json(allCreators);
    } catch (error) {
      console.error("Error fetching creators:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.get("/api/creators/top", async (_req, res) => {
    const topCreators = await db.query.creators.findMany({
      where: (creators, { ne }) => ne(creators.creator_channel_name, "admin"), // Exclude admin user
      orderBy: (creators, { desc }) => [desc(creators.createdAt)],
      limit: 5,
    });
    res.json(topCreators);
  });

  app.get("/api/creators/:id", async (req, res) => {
    const creatorId = parseInt(req.params.id);
    if (isNaN(creatorId)) {
      return res.status(400).send("Invalid creator ID");
    }

    const [creator] = await db
      .select()
      .from(creators)
      .where(eq(creators.id, creatorId))
      .limit(1);

    if (!creator) {
      return res.status(404).send("Creator not found");
    }

    res.json(creator);
  });

  app.get("/api/creators/:id/casts", async (req, res) => {
    const creatorId = parseInt(req.params.id);
    if (isNaN(creatorId)) {
      return res.status(400).send("Invalid creator ID");
    }

    const creatorCasts = await db.query.casts.findMany({
      where: eq(casts.creatorId, creatorId),
      with: {
        creator: true,
      },
      orderBy: (casts, { desc }) => [desc(casts.createdAt)],
    });
    res.json(creatorCasts);
  });

  app.get("/api/video-metadata", async (req, res) => {
    try {
      const { platform, id } = req.query;

      if (!platform || !id) {
        return res.status(400).send("Missing platform or video ID");
      }

      let metadata;
      switch (platform) {
        case "youtube":
          metadata = await fetchYouTubeMetadata(id as string);
          break;
        case "tiktok":
          metadata = await fetchTikTokMetadata(id as string);
          break;
        default:
          return res.status(400).send("Unsupported platform");
      }

      res.json(metadata);
    } catch (error: any) {
      console.error("Error fetching video metadata:", error);
      res.status(500).send(error.message);
    }
  });

  app.post("/api/upload-thumbnail", upload.single("thumbnail"), (req, res) => {
    if (!req.file) {
      return res.status(400).send("No file uploaded");
    }

    // Return the URL that can be used to access the file
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ url: fileUrl });
  });

  app.use("/uploads", express.static("uploads"));

  // Comments routes
  app.get("/api/casts/:castId/comments", async (req, res) => {
    const castComments = await db.query.comments.findMany({
      where: eq(comments.castId, parseInt(req.params.castId)),
      with: {
        user: true,
      },
      orderBy: (comments, { desc }) => [desc(comments.createdAt)],
    });
    res.json(castComments);
  });

  app.post("/api/casts/:castId/comments", async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    const { content } = req.body;
    if (!content) {
      return res.status(400).send("Comment content is required");
    }

    const [comment] = await db
      .insert(comments)
      .values({
        content,
        userId: req.user.id,
        castId: parseInt(req.params.castId),
      })
      .returning();

    const commentWithUser = await db.query.comments.findFirst({
      where: eq(comments.id, comment.id),
      with: {
        user: true,
      },
    });

    res.json(commentWithUser);
  });

  // Add new profile routes
  app.get("/api/creators/profile", async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    try {
      console.log("Fetching creator profile for user:", {
        userId: req.user.id,
        username: req.user.username
      });

      const [creator] = await db
        .select()
        .from(creators)
        .where(eq(creators.owner_id, req.user.id))
        .limit(1);

      if (!creator) {
        console.log("No creator profile found for user:", {
          userId: req.user.id,
          username: req.user.username
        });
        return res.json(null);
      }

      console.log("Found creator profile:", {
        userId: req.user.id,
        creatorId: creator.id,
        creatorName: creator.creator_channel_name
      });

      res.json(creator);
    } catch (error) {
      console.error("Error fetching creator profile:", {
        userId: req.user?.id,
        error
      });
      res.status(500).send("Failed to fetch creator profile");
    }
  });

  app.put("/api/creators/profile", async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    try {
      // Find existing creator profile
      const [existingCreator] = await db
        .select()
        .from(creators)
        .where(eq(creators.owner_id, req.user.id))
        .limit(1);

      if (!existingCreator) {
        // Create new creator profile
        const [newCreator] = await db
          .insert(creators)
          .values({
            owner_id: req.user.id,
            creator_channel_name:
              req.body.creator_channel_name || req.user.username,
            creator_channel_description:
              req.body.creator_channel_description || null,
            avatarUrl: req.body.avatarUrl || null,
            creator_channel_youtube: req.body.creator_channel_youtube || null,
            creator_channel_tiktok: req.body.creator_channel_tiktok || null,
            creator_channel_instagram:
              req.body.creator_channel_instagram || null,
            creator_channel_facebook: req.body.creator_channel_facebook || null,
            creator_channel_x: req.body.creator_channel_x || null,
          })
          .returning();

        return res.json(newCreator);
      }

      // Only update the creator record, not the user record
      const [updatedCreator] = await db
        .update(creators)
        .set({
          creator_channel_name:
            req.body.creator_channel_name ||
            existingCreator.creator_channel_name,
          creator_channel_description:
            req.body.creator_channel_description !== undefined
              ? req.body.creator_channel_description
              : existingCreator.creator_channel_description,
          avatarUrl: req.body.avatarUrl || existingCreator.avatarUrl,
          creator_channel_youtube:
            req.body.creator_channel_youtube !== undefined
              ? req.body.creator_channel_youtube
              : existingCreator.creator_channel_youtube,
          creator_channel_tiktok:
            req.body.creator_channel_tiktok !== undefined
              ? req.body.creator_channel_tiktok
              : existingCreator.creator_channel_tiktok,
          creator_channel_instagram:
            req.body.creator_channel_instagram !== undefined
              ? req.body.creator_channel_instagram
              : existingCreator.creator_channel_instagram,
          creator_channel_facebook:
            req.body.creator_channel_facebook !== undefined
              ? req.body.creator_channel_facebook
              : existingCreator.creator_channel_facebook,
          creator_channel_x:
            req.body.creator_channel_x !== undefined
              ? req.body.creator_channel_x
              : existingCreator.creator_channel_x,
        })
        .where(eq(creators.id, existingCreator.id))
        .returning();

      res.json(updatedCreator);
    } catch (error) {
      console.error("Error updating creator profile:", error);
      res.status(500).send("Failed to update creator profile");
    }
  });

  // Update the upload avatar endpoint
  app.post("/api/upload-avatar", upload.single("avatar"), async (req, res) => {
    if (!req.file) {
      return res.status(400).send("No file uploaded");
    }

    try {
      const avatarUrl = `/uploads/${req.file.filename}`;
      const uploadType = req.query.type as string; // 'user' or 'creator'

      if (uploadType === 'creator') {
        // Handle creator avatar upload
        const creatorId = parseInt(req.query.creatorId as string);
        if (isNaN(creatorId)) {
          return res.status(400).send("Invalid creator ID");
        }

        // Update creator avatar without touching user data
        const [updatedCreator] = await db
          .update(creators)
          .set({ avatarUrl })
          .where(eq(creators.id, creatorId))
          .returning();

        if (!updatedCreator) {
          return res.status(404).send("Creator not found");
        }

        return res.json({ url: avatarUrl });
      } else {
        // Handle user avatar upload
        if (!req.user?.id) {
          return res.status(401).send("Unauthorized");
        }

        // Update only user avatar
        const [updatedUser] = await db
          .update(users)
          .set({ avatarUrl })
          .where(eq(users.id, req.user.id))
          .returning();

        if (!updatedUser) {
          return res.status(404).send("User not found");
        }

        res.json({ url: avatarUrl });
      }
    } catch (error) {
      console.error("Error updating avatar:", error);
      res.status(500).send("Failed to update avatar");
    }
  });

  app.use("/uploads", express.static("uploads"));

  // Admin routes
  function requireAdmin(
    req: Express.Request,
    res: Express.Response,
    next: Express.NextFunction,
  ) {
    if (!req.user?.isAdmin) {
      return res.status(403).send("Forbidden");
    }
    next();
  }

  // Admin: User Management
  app.get("/api/admin/users", requireAdmin, async (req, res) => {
    const search = (req.query.search as string) || "";
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.perPage as string) || 10;
    const offset = (page - 1) * perPage;

    try {
      const allUsers = await db
        .select()
        .from(users)
        .where(search ? like(users.username, `%${search}%`) : undefined)
        .limit(perPage)
        .offset(offset);

      // Get total count for pagination
      const [{ count }] = await db
        .select({ count: sql<number>`count(*)` })
        .from(users)
        .where(search ? like(users.username, `%${search}%`) : undefined);

      res.json({
        users: allUsers,
        total: Number(count),
      });
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.put("/api/admin/users/:id", requireAdmin, async (req, res) => {
    const userId = parseInt(req.params.id);
    if (isNaN(userId)) {
      return res.status(400).send("Invalid user ID");
    }

    try {
      const [updatedUser] = await db
        .update(users)
        .set(req.body)
        .where(eq(users.id, userId))
        .returning();

      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.post("/api/admin/users", requireAdmin, async (req, res) => {
    try {
      const { username, email, password } = req.body;

      // Check if user already exists
      const [existingUser] = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (existingUser) {
        return res.status(400).send("Email already registered");
      }

      // Generate verification token
      const verificationToken = randomBytes(32).toString("hex");

      // Create user
      const [user] = await db
        .insert(users)
        .values({
          username,
          email,
          password: await crypto
            .pbkdf2Sync(
              password,
              process.env.SALT || "temporary-salt",
              10000,
              64,
              "sha512",
            )
            .toString("hex"),
          verificationToken,
          emailVerified: false,
        })
        .returning();

      // Log the verification URL (for development)
      console.log(
        `Verification URL for ${email}: /verify-email?token=${verificationToken}`,
      );

      res.json(user);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).send("Failed to create user");
    }
  });

  app.get("/api/verify-email", async (req, res) => {
    try {
      const { token } = req.query;

      if (!token) {
        return res.status(400).send("Verification token is required");
      }

      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.verificationToken, token as string))
        .limit(1);

      if (!user) {
        return res.status(400).send("Invalid verification token");
      }

      await db
        .update(users)
        .set({
          emailVerified: true,
          verificationToken: null,
        })
        .where(eq(users.id, user.id));

      res.redirect("/login?verified=true");
    } catch (error) {
      console.error("Error verifying email:", error);
      res.status(500).send("Failed to verify email");
    }
  });

  app.put(
    "/api/admin/users/:id/toggle-admin",
    requireAdmin,
    async (req, res) => {
      const userId = parseInt(req.params.id);
      if (isNaN(userId)) {
        return res.status(400).send("Invalid user ID");
      }

      try {
        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.id, userId))
          .limit(1);

        if (!user) {
          return res.status(404).send("User not found");
        }

        const [updatedUser] = await db
          .update(users)
          .set({ isAdmin: !user.isAdmin })
          .where(eq(users.id, userId))
          .returning();

        res.json(updatedUser);
      } catch (error) {
        console.error("Error toggling admin status:", error);
        res.status(500).send("Internal server error");
      }
    },
  );

  // Admin: Cast Management
  app.get("/api/admin/casts", requireAdmin, async (req, res) => {
    const search = (req.query.search as string) || "";
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.perPage as string) || 10;
    const sortBy = (req.query.sortBy as string) || "createdAt";
    const sortOrder = (req.query.sortOrder as "asc" | "desc") || "desc";
    const categoryId = req.query.categoryId
      ? parseInt(req.query.categoryId as string)
      : undefined;
    const offset = (page - 1) * perPage;

    try {
      let query = db.query.casts;
      let whereConditions = [];

      if (search) {
        whereConditions.push(like(casts.title, `%${search}%`));
      }

      if (categoryId) {
        whereConditions.push(eq(casts.categoryId, categoryId));
      }

      const whereClause =
        whereConditions.length > 0 ? and(...whereConditions) : undefined;

      const allCasts = await query.findMany({
        where: whereClause,
        with: {
          creator: true,
          category: true,
        },
        limit: perPage,
        offset,
        orderBy: (casts, { asc, desc }) => [
          sortOrder === "asc"
            ? asc(casts[sortBy as keyof typeof casts])
            : desc(casts[sortBy as keyof typeof casts]),
        ],
      });

      // Get total count for pagination
      const [{ count }] = await db
        .select({ count: sql<number>`count(*)` })
        .from(casts)
        .where(whereClause);

      res.json({
        casts: allCasts,
        total: Number(count),
      });
    } catch (error) {
      console.error("Error fetching casts:", error);
      res.status(500).send("Internal server error");
    }
  });

  // Add the delete endpoint
  app.delete("/api/admin/casts/:id", requireAdmin, async (req, res) => {
    const castId = parseInt(req.params.id);
    if (isNaN(castId)) {
      return res.status(400).send("Invalid cast ID");
    }

    try {
      // First check if the cast exists
      const [existingCast] = await db
        .select()
        .from(casts)
        .where(eq(casts.id, castId))
        .limit(1);

      if (!existingCast) {
        return res.status(404).send("Cast not found");
      }

      // Delete related records first
      try {
        await db
          .delete(collectionItems)
          .where(eq(collectionItems.castId, castId));
      } catch (error) {
        console.log("Warning: Could not delete collection items", error);
        // Continue with deletion even if this fails
      }

      try {
        await db.delete(comments).where(eq(comments.castId, castId));
      } catch (error) {
        console.log("Warning: Could not delete comments", error);
        // Continue with deletion even if this fails
      }

      // Finally delete the cast
      await db.delete(casts).where(eq(casts.id, castId));

      res.json({ message: "Cast deleted successfully" });
    } catch (error) {
      console.error("Error deleting cast:", error);
      res.status(500).send("Failed to delete cast. Please try again later.");
    }
  });

  // Add or update a cast
  app.post("/api/admin/casts", requireAdmin, async (req, res) => {
    try {
      const { title, url, description, categoryId } = req.body;

      const [cast] = await db
        .insert(casts)
        .values({
          title,
          url,
          description,
          categoryId: categoryId ? parseInt(categoryId) : null,
          userId: req.user.id,
        })
        .returning();

      res.json(cast);
    } catch (error) {
      console.error("Error creating cast:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.put("/api/admin/casts/:id", requireAdmin, async (req, res) => {
    const castId = parseInt(req.params.id);
    if (isNaN(castId)) {
      return res.status(400).send("Invalid cast ID");
    }

    try {
      const [updatedCast] = await db
        .update(casts)
        .set({
          ...req.body,
          categoryId: req.body.categoryId
            ? parseInt(req.body.categoryId)
            : null,
        })
        .where(eq(casts.id, castId))
        .returning();

      if (!updatedCast) {
        return res.status(404).send("Cast not found");
      }

      res.json(updatedCast);
    } catch (error) {
      console.error("Error updating cast:", error);
      res.status(500).send("Internal server error");
    }
  });

  // Admin: Creator Management
  // Update admin creator avatar endpoint to be independent
  app.put("/api/admin/creators/:id/avatar", requireAdmin, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      const { avatarUrl } = req.body;

      if (isNaN(creatorId)) {
        return res.status(400).send("Invalid creator ID");
      }

      // Only update the creator's avatar
      const [updatedCreator] = await db
        .update(creators)
        .set({ avatarUrl })
        .where(eq(creators.id, creatorId))
        .returning();

      if (!updatedCreator) {
        return res.status(404).send("Creator not found");
      }

      res.json(updatedCreator);
    } catch (error) {
      console.error("Error updating creator avatar:", error);
      res.status(500).send("Failed to update creator avatar");
    }
  });

  app.post("/api/admin/creators", requireAdmin, async (req, res) => {
    try {
      const creatorData = {
        ...req.body,
        owner_id: null, // Allow creating creators without an owner
      };

      const [creator] = await db
        .insert(creators)
        .values(creatorData)
        .returning();

      res.json(creator);
    } catch (error) {
      console.error("Error creating creator:", error);
      res.status(500).send("Failed to create creator");
    }
  });

  app.put("/api/admin/creators/:id", requireAdmin, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      if (isNaN(creatorId)) {
        return res.status(400).send("Invalid creator ID");
      }

      const [updatedCreator] = await db
        .update(creators)
        .set(req.body)
        .where(eq(creators.id, creatorId))
        .returning();

      if (!updatedCreator) {
        return res.status(404).send("Creator not found");
      }

      res.json(updatedCreator);
    } catch (error) {
      console.error("Error updating creator:", error);
      res.status(500).send("Failed to update creator");
    }
  });

  app.delete("/api/admin/creators/:id", requireAdmin, async (req, res) => {
    const creatorId = parseInt(req.params.id);
    if (isNaN(creatorId)) {
      return res.status(400).send("Invalid creator ID");
    }

    try {
      const result = await db.transaction(async (tx) => {
        // First check if creator exists
        const [creator] = await tx
          .select()
          .from(creators)
          .where(eq(creators.id, creatorId))
          .limit(1);

        if (!creator) {
          throw new Error("Creator not found");
        }

        // Delete all related data first
        const creatorCasts = await tx
          .select()
          .from(casts)
          .where(eq(casts.creatorId, creatorId));

        // Delete all related data first
        for (const cast of creatorCasts) {
          await tx
            .delete(collectionItems)
            .where(eq(collectionItems.castId, cast.id));
        }

        await tx.delete(casts).where(eq(casts.creatorId, creatorId));

        // Finally delete the creator
        await tx.delete(creators).where(eq(creators.id, creatorId));

        return { message: "Creator and related data deleted successfully" };
      });

      res.json(result);
    } catch (error) {
      console.error("Error deleting creator:", error);
      res.status(500).send("Failed to delete creator");
    }
  });

  // Admin: Changelog Management
  app.get("/api/admin/changelog", requireAdmin, async (_req, res) => {
    try {
      const changelog = await fs.readFile("CHANGELOG.txt", "utf-8");
      res.json(changelog);
    } catch (error) {
      console.error("Error reading changelog:", error);
      res.status(500).send("Failed to read changelog");
    }
  });

  // Add a new route for the dashboard home
  app.get("/api/dashboard", requireAdmin, async (_req, res) => {
    try {
      const [{ count: totalUsers }] = await db
        .select({ count: sql<number>`count(*)` })
        .from(users);

      const [{ count: totalCasts }] = await db
        .select({ count: sql<number>`count(*)` })
        .from(casts);

      const [{ count: totalCreators }] = await db
        .select({ count: sql<number>`count(*)` })
        .from(creators);

      const [{ count: totalCollections }] = await db
        .select({ count: sql<number>`count(*)` })
        .from(collections);

      const recentUsers = await db.query.users.findMany({
        orderBy: (users, { desc }) => [desc(users.createdAt)],
        limit: 5,
      });

      const recentCasts = await db.query.casts.findMany({
        with: {
          creator: true,
        },
        orderBy: (casts, { desc }) => [desc(casts.createdAt)],
        limit: 5,
      });

      const recentCreators = await db.query.creators.findMany({
        orderBy: (creators, { desc }) => [desc(creators.createdAt)],
        limit: 5,
      });

      const recentCollections = await db.query.collections.findMany({
        with: {
          user: true,
        },
        orderBy: (collections, { desc }) => [desc(collections.createdAt)],
        limit: 5,
      });

      res.json({
        stats: {
          totalUsers,
          totalCasts,
          totalCreators,
          totalCollections,
        },
        recent: {
          users: recentUsers,
          casts: recentCasts,
          creators: recentCreators,
          collections: recentCollections,
        },
      });
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      res.status(500).send("Failed to fetch dashboard data");
    }
  });
}