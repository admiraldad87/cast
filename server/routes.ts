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
  menuItems,
  creeks,
  counties
} from "@db/schema";
import { eq, and, ne, like, sql, or } from "drizzle-orm";
import { setupAuth } from "./auth";
import multer from "multer";
import { randomBytes } from "crypto";
import path from "path";
import fs from "fs/promises";
import express from "express";
import crypto from "crypto";
import { statistics } from "@db/schema";
import { startOfDay, subDays } from "date-fns";
import { format } from 'date-fns'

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

  // Category Management Routes
  app.get("/api/categories", async (_req, res) => {
    const allCategories = await db.query.categories.findMany({
      orderBy: (categories, { asc }) => [asc(categories.name)],
    });
    res.json(allCategories);
  });

  app.post("/api/admin/categories", requireAdmin, async (req, res) => {
    try {
      const [category] = await db
        .insert(categories)
        .values(req.body)
        .returning();
      res.json(category);
    } catch (error) {
      console.error("Error creating category:", error);
      res.status(500).send("Failed to create category");
    }
  });

  app.put("/api/admin/categories/:id", requireAdmin, async (req, res) => {
    try {
      const categoryId = parseInt(req.params.id);
      if (isNaN(categoryId)) {
        return res.status(400).send("Invalid category ID");
      }

      const [category] = await db
        .update(categories)
        .set(req.body)
        .where(eq(categories.id, categoryId))
        .returning();

      if (!category) {
        return res.status(404).send("Category not found");
      }

      res.json(category);
    } catch (error) {
      console.error("Error updating category:", error);
      res.status(500).send("Failed to update category");
    }
  });

  app.delete("/api/admin/categories/:id", requireAdmin, async (req, res) => {
    try {
      const categoryId = parseInt(req.params.id);
      if (isNaN(categoryId)) {
        return res.status(400).send("Invalid category ID");
      }

      await db.delete(categories).where(eq(categories.id, categoryId));
      res.json({ message: "Category deleted successfully" });
    } catch (error) {
      console.error("Error deleting category:", error);
      res.status(500).send("Failed to delete category");
    }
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

    try {
      // Check if URL already exists
      const [existingCast] = await db
        .select()
        .from(casts)
        .where(eq(casts.url, req.body.url))
        .limit(1);

      if (existingCast) {
        return res.status(400).send("This video has already been shared");
      }

      const cast = await db
        .insert(casts)
        .values({
          ...req.body,
          userId: req.user.id,
        })
        .returning();

      res.json(cast[0]);
    } catch (error: any) {
      if (error.code === '23505' && error.constraint === 'casts_url_key') {
        return res.status(400).send("This video has already been shared");
      }
      throw error;
    }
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
      const [creator] = await db.query.creators.findMany({
        where: eq(creators.owner_id, req.user.id),
        limit: 1,
      });

      if (!creator) {
        return res.status(404).send("Creator profile not found");
      }

      res.json(creator);
    } catch (error) {
      console.error("Error fetching creator profile:", error);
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
  // Update the requireAdmin middleware with comprehensive session debugging
  function requireAdmin(
    req: Express.Request,
    res: Express.Response,
    next: Express.NextFunction,
  ) {
    if (!req.user) {
      return res.status(403).send("Forbidden - Not authenticated");
    }

    if (!req.user.isAdmin) {
      return res.status(403).send("Forbidden - Not authorized");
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

      const sort = req.query.sort as string;
      const allCasts = await query.findMany({
        where: whereClause,
        with: {
          creator: true,
          category: true,
        },
        limit: perPage,
        offset,
        orderBy: (casts, { asc, desc }) => [
          sort === 'random'
            ? sql`RANDOM()`
            : sortOrder === "asc"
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
  app.post("/api/admin/casts/bulk", requireAdmin, async (req, res) => {
    try {
      const { videos, creatorId } = req.body;

      if (!videos) {
        return res.status(400).json({ error: "Videos array is required" });
      }

      const results = {
        success: [],
        failed: []
      };

      // Handle nested array structure and ensure we get a flat array of video IDs
      if (!Array.isArray(videos)) {
        throw new Error("Videos must be an array");
      }

      const videoIds = Array.isArray(videos[0]) ? videos[0] : videos;

      if (!Array.isArray(videoIds) || !videoIds.every(id => typeof id === 'string')) {
        throw new Error("Invalid video IDs format - expected array of strings");
      }

      for (const videoId of videoIds) {
        try {
          // Fetch video metadata from YouTube
          const metadata = await fetchYouTubeMetadata(videoId);

          if (!metadata) {
            throw new Error("Failed to fetch video metadata");
          }

          // Create cast entry
          const [cast] = await db
            .insert(casts)
            .values({
              title: metadata.title,
              description: metadata.description,
              url: `https://youtube.com/watch?v=${videoId}`,
              thumbnailUrl: metadata.thumbnailUrl,
              userId: req.user.id,
              creatorId: creatorId ? parseInt(creatorId) : null,
            })
            .returning();

          results.success.push({ videoId, cast });
        } catch (error) {
          console.error(`Error processing video ${videoId}:`, error);
          results.failed.push({
            videoId,
            error: error instanceof Error ? error.message : "Unknown error occurred"
          });
        }
      }

      res.json(results);
    } catch (error) {
      console.error("Error in bulk import:", error);      res.status(500).json({
        error: "Failed to process bulk import",
        details: error instanceof Error ? error.message : "Unknown error occurred"
      });
    }  });

  app.post("/api/admin/casts", requireAdmin, async (req, res) => {
    try {
      const { title, url, description, categoryId } = req.body;

      // Check if URL already exists
      const [existingCast] = await db
        .select()
        .from(casts)
        .where(eq(casts.url, url))
        .limit(1);

      if (existingCast) {
        return res.status(400).send("This video has already been shared");
      }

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

        // Delete all related data
        const creatorCasts = await tx
          .select()
          .from(casts)
          .where(eq(casts.creatorId, creatorId));

        for (const cast of creatorCasts) {
          await tx.delete(comments).where(eq(comments.castId, cast.id));
          await tx
            .delete(collectionItems)
            .where(eq(collectionItems.castId, cast.id));
        }

        await tx.delete(casts).where(eq(casts.creatorId, creatorId));

        // Finally delete the creator
        await tx.delete(creators).where(eq(creators.id, creatorId));

        return creator;
      });

      if (result) {
        res.json({ message: "Creator deleted successfully", creator: result });
      } else {
        res.status(404).send("Creator not found");
      }
    } catch (error) {
      console.error("Error deleting creator:", error);
      if (error.message === "Creator not found") {
        res.status(404).send(error.message);
      } else {
        res.status(500).send("Failed to delete creator");
      }
    }
  });

  app.get("/api/admin/creators", requireAdmin, async (req, res) => {
    const search = (req.query.search as string) || "";
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.perPage as string) || 10;
    const offset = (page - 1) * perPage;

    try {
      const allCreators = await db.query.creators.findMany({
        where: search
          ? like(creators.creator_channel_name, `%${search}%`)
          : undefined,
        limit: perPage,
        offset,
      });

      // Get total count for pagination
      const [{ count }] = await db
        .select({ count: sql<number>`count(*)` })
        .from(creators)
        .where(
          search
            ? like(creators.creator_channel_name, `%${search}%`)
            : undefined,
        );

      res.json({
        creators: allCreators,
        total: Number(count),
      });
    } catch (error) {
      console.error("Error fetching creators:", error);
      res.status(500).send("Internal server error");
    }
  });

  // Admin user verification endpoint
  app.post("/api/admin/users/:id/verify", requireAdmin, async (req, res) => {
    const userId = parseInt(req.params.id);
    if (isNaN(userId)) {
      return res.status(400).send("Invalid user ID");
    }

    try {
      const [user] = await db
        .update(users)
        .set({
          emailVerified: true,
          verificationToken: null,
        })
        .where(eq(users.id, userId))
        .returning();

      if (!user) {
        return res.status(404).send("User not found");
      }

      res.json(user);
    } catch (error) {
      console.error("Error verifying user:", error);
      res.status(500).send("Internal server error");
    }
  });

  // Add this endpoint after the existing creator management endpoints
  // Transfer creator ownership
  app.put("/api/admin/creators/:id/transfer-ownership", requireAdmin, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      const newOwnerId = req.body.newOwnerId ? parseInt(req.body.newOwnerId) : null;

      if (isNaN(creatorId)) {
        return res.status(400).send("Invalid creator ID");
      }

      // Validate new owner exists if provided
      if (newOwnerId !== null) {
        const [newOwner] = await db
          .select()
          .from(users)
          .where(eq(users.id, newOwnerId))
          .limit(1);

        if (!newOwner) {
          return res.status(404).send("New owner not found");
        }
      }

      // Update creator ownership
      const [updatedCreator] = await db
        .update(creators)
        .set({
          owner_id: newOwnerId,
          // Update timestamp to reflect the change
          createdAt: new Date()
        })
        .where(eq(creators.id, creatorId))
        .returning();

      if (!updatedCreator) {
        return res.status(404).send("Creator not found");
      }

      res.json(updatedCreator);
    } catch (error) {
      console.error("Error transferring creator ownership:", error);
      res.status(500).send("Failed to transfer creator ownership");
    }
  });

  // Menu Management Routes
  app.get("/api/admin/menu", requireAdmin, async (_req, res) => {
    try {
      const allMenuItems = await db.query.menuItems.findMany({
        orderBy: (menuItems, { asc }) => [asc(menuItems.order)],
      });
      res.json(allMenuItems);
    } catch (error) {
      console.error("Error fetching menu items:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.post("/api/admin/menu", requireAdmin, async (req, res) => {
    try {
      const menuData = {
        label: req.body.label,
        url: req.body.url,
        icon: req.body.icon || null,
        menuType: req.body.menuType || 'admin',
        permissionLevel: req.body.permissionLevel || 'admin',
        order: req.body.order || 0,
        active: req.body.active !== undefined ? req.body.active : true,
        parentId: req.body.parentId || null,
      };

      // Ensure unique label for the menu type
      const existingItem = await db.query.menuItems.findFirst({
        where: (items, { and, eq }) =>
          and(eq(items.label, menuData.label), eq(items.menuType, menuData.menuType))
      });

      if (existingItem) {
        return res.status(400).json({ error: "Menu item with this label already exists in this menu" });
      }

      const [menuItem] = await db
        .insert(menuItems)
        .values(menuData)
        .returning();

      res.json(menuItem);
    } catch (error) {
      console.error("Error creating menu item:", error);
      res.status(500).send("Failed to create menu item");
    }
  });

  app.get("/api/admin/menu", requireAdmin, async (_req, res) => {
    try {
      const allMenuItems = await db.query.menuItems.findMany({
        orderBy: (menuItems, { asc }) => [asc(menuItems.order)],
      });
      res.json(allMenuItems);
    } catch (error) {
      console.error("Error fetching menu items:", error);
      res.status(500).send("Failed to fetch menu items");
    }
  });

  app.put("/api/admin/menu/:id", requireAdmin, async (req, res) => {
    const menuItemId = parseInt(req.params.id);
    if (isNaN(menuItemId)) {
      return res.status(400).send("Invalid menu item ID");
    }

    try {
      const menuData = {
        label: req.body.label,
        url: req.body.url,
        icon: req.body.icon || null,
        menuType: req.body.menuType,
        permissionLevel: req.body.permissionLevel || 'admin',
        order: req.body.order || 0,
        active: req.body.active !== undefined ? req.body.active : true,
        parentId: req.body.parentId || null,
      };
      console.log("Updating menu item with data:", menuData);
      const [updatedMenuItem] = await db
        .update(menuItems)
        .set(menuData)
        .where(eq(menuItems.id, menuItemId))
        .returning();

      if (!updatedMenuItem) {
        return res.status(404).send("Menu item not found");
      }

      res.json(updatedMenuItem);
    } catch (error) {
      console.error("Error updating menu item:", error);
      res.status(500).send("Failed to update menu item");
    }
  });

  app.put("/api/admin/menu/reorder", requireAdmin, async (req, res) => {
    try {
      const { items } = req.body;

      if (!Array.isArray(items)) {
        return res.status(400).send("Invalid items format");
      }

      // Update each item's order in a transaction
      await db.transaction(async (tx) => {
        for (const item of items) {
          if (!item.id || typeof item.order !== 'number') {
            throw new Error("Invalid item format");
          }
          await tx
            .update(menuItems)
            .set({ order: item.order })
            .where(eq(menuItems.id, item.id));
        }
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Error updating menu items:", error);
      res.status(500).send("Failed to update menu items");
    }
  });

  app.delete("/api/admin/menu/:id", requireAdmin, async (req, res) => {
    const menuItemId = parseInt(req.params.id);
    if (isNaN(menuItemId)) {
      return res.status(400).send("Invalid menu item ID");
    }

    try {
      await db.delete(menuItems).where(eq(menuItems.id, menuItemId));
      res.json({ message: "Menu item deleted successfully" });
    } catch (error) {
      console.error("Error deleting menu item:", error);
      res.status(500).send("Failed to delete menu item");
    }
  });
  app.get("/api/menu", async (req, res) => {
    try {
      const menuType = req.query.type as string || "main";

      const menuItemsList = await db.query.menuItems.findMany({
        where: eq(menuItems.menuType, menuType),
        orderBy: (menuItems, { asc }) => [asc(menuItems.order)],
      });

      if (!menuItemsList) {
        return res.status(404).json({ error: "No menu items found" });
      }

      res.json(menuItemsList);
    } catch (error) {
      console.error("Error fetching menu items:", error);
      res.status(500).json({ error: "Failed to fetch menu items" });
    }
  });
  // Add these routes inside the registerRoutes function before the last closing brace

  // Creek Management Routes
  app.get("/api/admin/creeks", requireAdmin, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const perPage = parseInt(req.query.perPage as string) || 50;
      const search = (req.query.search as string) || '';
      const offset = (page - 1) * perPage;

      const searchCondition = search ?
        or(
          sql`LOWER(${creeks.name}) LIKE ${'%' + search.toLowerCase() + '%'}`,
          sql`${creeks.usgsId} LIKE ${'%' + search + '%'}`
        ) :
        sql`1=1`;

      const [{ count }] = await db
        .select({ count: sql<number>`count(*)` })
        .from(creeks)
        .where(searchCondition);

      const paginatedCreeks = await db.query.creeks.findMany({
        where: searchCondition,
        with: {
          county: true,
        },
        orderBy: (creeks, { desc }) => [desc(creeks.createdAt)],
        limit: perPage,
        offset: offset
      });

      res.json({
        creeks: paginatedCreeks,
        total: Number(count),
        currentPage: page,
        totalPages: Math.ceil(Number(count) / perPage)
      });
    } catch (error) {
      console.error("Error fetching creeks:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.post("/api/admin/creeks", requireAdmin, async (req, res) => {
    try {
      const { usgsUrl } = req.body;
      const usgsId = usgsUrl.match(/monitoring-location\/(\d+)/)?.[1];

      if (!usgsId) {
        return res.status(400).send("Invalid USGS URL");
      }

      // Fetch USGS data
      const usgsResponse = await fetch(`https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${usgsId}&parameterCd=00065,00060`);
      const usgsData = await usgsResponse.json();

      const timeSeries = usgsData.value.timeSeries;
      const siteInfo = timeSeries[0]?.sourceInfo;

      if (!siteInfo) {
        return res.status(404).send("USGS site data not found");
      }

      // Extract values
      const gaugeHeight = timeSeries.find(ts => ts.variable.variableCode[0].value === "00065")
        ?.values[0]?.value[0]?.value;
      const discharge = timeSeries.find(ts => ts.variable.variableCode[0].value === "00060")
        ?.values[0]?.value[0]?.value;

      // Debug information
      const debugInfo = {
        usgsId,
        siteName: siteInfo.siteName,
        countyCode: siteInfo.siteProperty.find(p => p.name === "countyCd")?.value,
        timestamp: new Date(),
        gaugeHeight,
        discharge,
        coordinates: {
          latitude: siteInfo.geoLocation.geogLocation.latitude,
          longitude: siteInfo.geoLocation.geogLocation.longitude
        },
        rawTimeSeries: timeSeries,
      };

      console.log('USGS Debug Data:', JSON.stringify(debugInfo, null, 2));

      const [creek] = await db
        .insert(creeks)
        .values({
          usgsId,
          name: siteInfo.siteName,
          countyCode: siteInfo.siteProperty.find(p => p.name === "countyCd")?.value,
          lastReadTime: new Date(),
          lastReadHeight: gaugeHeight,
          lastReadDischarge: discharge,
          latitude: siteInfo.geoLocation.geogLocation.latitude,
          longitude: siteInfo.geoLocation.geogLocation.longitude,
          active: true,
        })
        .returning();

      res.json({ creek, debug: debugInfo });
    } catch (error) {
      console.error("Error creating creek:", error);
      res.status(500).send("Failed to create creek");
    }
  });

  app.put("/api/admin/creeks/:id", requireAdmin, async (req, res) => {
    try {
      const creekId = parseInt(req.params.id);
      if (isNaN(creekId)) {
        return res.status(400).send("Invalid creek ID");
      }

      const [updatedCreek] = await db
        .update(creeks)
        .set({
          ...req.body,
          countyId: req.body.countyId ? parseInt(req.body.countyId) : null,
          lastUpdated: new Date(),
        })
        .where(eq(creeks.id, creekId))
        .returning();

      if (!updatedCreek) {
        return res.status(404).send("Creek not found");
      }

      res.json(updatedCreek);
    } catch (error) {
      console.error("Error updating creek:", error);
      res.status(500).send("Failed to update creek");
    }
  });

  app.delete("/api/admin/creeks/:id", requireAdmin, async (req, res) => {
    try {
      const creekId = parseInt(req.params.id);
      if (isNaN(creekId)) {
        return res.status(400).send("Invalid creek ID");
      }

      await db.delete(creeks).where(eq(creeks.id, creekId));
      res.json({ message: "Creek deleted successfully" });
    } catch (error) {
      console.error("Error deleting creek:", error);
      res.status(500).send("Failed to delete creek");
    }
  });

  // Add this route to fetch counties for the dropdown
  app.get("/api/counties", async (_req, res) => {
    try {
      const allCounties = await db.query.counties.findMany({
        orderBy: (counties, { asc }) => [
          asc(counties.stateName),
          asc(counties.countyName)
        ],
      });
      res.json(allCounties);
    } catch (error) {
      console.error("Error fetching counties:", error);
      res.status(500).send("Internal server error");
    }
  });

  async function fetchYouTubeMetadata(videoId: string) {
    const API_KEY = process.env.YOUTUBE_API_KEY;
    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${API_KEY}`,
    );

    if (!response.ok) throw new Error("Failed to fetch YouTube data");

    const data = await response.json();
    if (!data.items?.[0]) throw new Error("Video not found");

    const snippet = data.items[0].snippet;
    return {
      title: snippet.title,
      description: snippet.description,
      thumbnailUrl:
        snippet.thumbnails.high?.url || snippet.thumbnails.default?.url,
    };
  }

  async function fetchTikTokMetadata(videoId: string) {
    try {
      // Fetch the TikTok video page
      const response = await fetch(
        `https://www.tiktok.com/oembed?url=https://www.tiktok.com/video/${videoId}`,
        {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
          },
        },
      );

      if (!response.ok) throw new Error("Failed to fetch TikTok data");

      const data = await response.json();
      return {
        title: data.title || "TikTok Video",
        description: data.author_name ? `Video by ${data.author_name}` : "",
        thumbnailUrl:
          data.thumbnail_url ||
          `https://www.tiktok.com/api/img/?itemId=${videoId}`,
      };
    } catch (error) {
      console.error("Error fetching TikTok metadata:", error);
      // Fallback to basic metadata if scraping fails
      return {
        title: "TikTok Video",
        description: "Video from TikTok",
        thumbnailUrl: `https://www.tiktok.com/api/img/?itemId=${videoId}`,
      };
    }
  }
  // Update the bulk import endpoint with better session handling and debugging
  app.post("/api/admin/creeks/bulk", requireAdmin, async (req, res) => {
    console.log("Bulk import request received with body:", req.body);

    try {
      const { sites } = req.body;

      if (!Array.isArray(sites)) {
        return res.status(400).json({
          error: "Invalid request format. Expected array of site IDs",
          received: sites
        });
      }

      console.log(`Starting import of ${sites.length} creeks:`, sites);

      const results = {
        success: [],
        failed: []
      };

      for (const siteId of sites) {
        try {
          console.log(`Processing site ${siteId}...`);

          // Check if creek already exists
          const [existingCreek] = await db
            .select()
            .from(creeks)
            .where(eq(creeks.usgsId, siteId))
            .limit(1);

          if (existingCreek) {
            console.log(`Creek ${siteId} already exists, skipping...`);
            results.failed.push({
              siteId,
              error: "Creek already exists"
            });
            continue;
          }

          // Fetch site info from USGS
          console.log(`Fetching USGS data for site ${siteId}...`);
          const response = await fetch(
            `https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${siteId}&parameterCd=00065,00060`
          );

          if (!response.ok) {
            throw new Error(`USGS API error: ${response.statusText}`);
          }

          const data = await response.json();
          const timeSeries = data.value.timeSeries;

          if (!timeSeries || timeSeries.length === 0) {
            throw new Error("No data available for site");
          }

          const siteInfo = timeSeries[0].sourceInfo;
          console.log(`Got USGS data for ${siteId}:`, siteInfo.siteName);

          // Create creek record
          const [creek] = await db.insert(creeks).values({
            usgsId: siteId,
            name: siteInfo.siteName,
            description: `USGS monitoring location ${siteId}`,
            latitude: String(siteInfo.geoLocation.geogLocation.latitude),
            longitude: String(siteInfo.geoLocation.geogLocation.longitude),
            lastUpdated: new Date(),
            metadata: data,
            active: true
          }).returning();

          console.log(`Successfully imported creek ${siteId}: ${creek.name}`);
          results.success.push({
            siteId,
            creekId: creek.id,
            name: creek.name
          });

        } catch (error) {
          console.error(`Error importing site ${siteId}:`, error);
          results.failed.push({
            siteId,
            error: error instanceof Error ? error.message : String(error)
          });
        }
      }

      console.log("Import complete. Results:", results);
      res.json(results);

    } catch (error) {
      console.error("Bulk import error:", error);
      res.status(500).json({
        error: "Failed to process bulk import",
        details: error instanceof Error ? error.message : String(error)
      });
    }
  });
  // Admin Dashboard Statistics Routes
  app.get("/api/admin/statistics/current", requireAdmin, async (_req, res) => {
    try {
      const today = new Date();
      const sevenDaysAgo = subDays(today, 7);
      const fourteenDaysAgo = subDays(today, 14);

      // Get current counts with proper COALESCE to handle nulls
      const [{ count: totalUsers }] = await db
        .select({ count: sql<number>`COALESCE(count(*)::integer, 0)` })
        .from(users);

      const [{ count: totalCasts }] = await db
        .select({ count: sql<number>`COALESCE(count(*)::integer, 0)` })
        .from(casts);

      const [{ count: totalCreators }] = await db
        .select({ count: sql<number>`COALESCE(count(*)::integer, 0)` })
        .from(creators);

      const [{ count: totalCollections }] = await db
        .select({ count: sql<number>`COALESCE(count(*)::integer, 0)` })
        .from(collections);

      const [{ count: totalComments }] = await db
        .select({ count: sql<number>`COALESCE(count(*)::integer, 0)` })
        .from(comments);

      // Get total likes with proper COALESCE
      const [{ sum: totalLikes }] = await db
        .select({
          sum: sql<number>`COALESCE(sum(COALESCE(${casts.likes}, 0)), 0)::integer`
        })
        .from(casts);

      // Get active users from the last 7 days with proper date handling
      const [{ count: activeUsers }] = await db
        .select({
          count: sql<number>`COALESCE(count(DISTINCT user_id)::integer, 0)`
        })
        .from(sql`(
          SELECT user_id FROM ${comments} 
          WHERE created_at > ${sevenDaysAgo}::timestamp
          UNION
          SELECT user_id FROM ${casts} 
          WHERE created_at > ${sevenDaysAgo}::timestamp
        ) as active`);

      // Calculate engagement rate
      const engagementRate = totalUsers > 0 
        ? ((activeUsers / totalUsers) * 100).toFixed(1) 
        : "0.0";

      // Get 7-day historical data with proper date handling
      const sevenDayData = await db
        .select({
          users: sql<number>`count(*)::integer`,
          casts: sql<number>`count(DISTINCT ${casts.id})::integer`,
          creators: sql<number>`count(DISTINCT ${creators.id})::integer`,
        })
        .from(users)
        .where(sql`${users.createdAt} < ${sevenDaysAgo}::timestamp`);

      // Get 14-day historical data with proper date handling
      const fourteenDayData = await db
        .select({
          users: sql<number>`count(*)::integer`,
          casts: sql<number>`count(DISTINCT ${casts.id})::integer`,
          creators: sql<number>`count(DISTINCT ${creators.id})::integer`,
        })
        .from(users)
        .where(sql`${users.createdAt} < ${fourteenDaysAgo}::timestamp`);

      const sevenDayStats = sevenDayData[0] || { users: 0, casts: 0, creators: 0 };
      const fourteenDayStats = fourteenDayData[0] || { users: 0, casts: 0, creators: 0 };

      // Calculate growth with proper null handling
      const sevenDayGrowth = {
        users: totalUsers - sevenDayStats.users,
        casts: totalCasts - sevenDayStats.casts,
        creators: totalCreators - sevenDayStats.creators,
      };

      const fourteenDayGrowth = {
        users: totalUsers - fourteenDayStats.users,
        casts: totalCasts - fourteenDayStats.casts,
        creators: totalCreators - fourteenDayStats.creators,
      };

      // Get top categories with proper null handling
      const topCategoriesResult = await db
        .select({
          name: sql<string>`COALESCE(${categories.name}, 'Uncategorized')`,
          count: sql<number>`count(*)::integer`
        })
        .from(casts)
        .leftJoin(categories, eq(casts.categoryId, categories.id))
        .groupBy(categories.name)
        .orderBy(sql`count(*) desc`)
        .limit(5);

      const topCategories = topCategoriesResult.reduce((acc, { name, count }) => {
        acc[name] = count;
        return acc;
      }, {} as Record<string, number>);

      // Store current statistics with proper date handling
      await db
        .insert(statistics)
        .values({
          date: sql`${today}::date`,
          totalUsers,
          totalCasts,
          totalCreators,
          totalCollections,
          totalComments,
          totalLikes,
          activeUsers,
          topCategories,
        })
        .onConflictDoUpdate({
          target: [statistics.date],
          set: {
            totalUsers,
            totalCasts,
            totalCreators,
            totalCollections,
            totalComments,
            totalLikes,
            activeUsers,
            topCategories,
            createdAt: sql`CURRENT_TIMESTAMP`,
          },
        });

      // Get historical data with proper date handling
      const historicalStats = await db
        .select({
          date: sql<string>`to_char(${statistics.date}, 'YYYY-MM-DD')`,
          totalUsers: statistics.totalUsers,
          totalCasts: statistics.totalCasts,
          totalCreators: statistics.totalCreators,
          totalCollections: statistics.totalCollections,
          totalComments: statistics.totalComments,
          totalLikes: statistics.totalLikes,
          activeUsers: statistics.activeUsers,
        })
        .from(statistics)
        .where(sql`${statistics.date} > ${fourteenDaysAgo}::date`)
        .orderBy(statistics.date);

      res.json({
        current: {
          totalUsers,
          totalCasts,
          totalCreators,
          totalCollections,
          totalComments,
          totalLikes,
          activeUsers,
          engagementRate,
          topCategories,
          sevenDayGrowth,
          fourteenDayGrowth,
        },
        historical: historicalStats.length > 0 ? historicalStats : [{
          date: format(today, 'yyyy-MM-dd'),
          totalUsers,
          totalCasts,
          totalCreators,
          totalCollections,
          totalComments,
          totalLikes,
          activeUsers,
        }],
      });
    } catch (error) {
      console.error("Error fetching admin statistics:", error);
      res.status(500).json({
        error: "Failed to fetch statistics",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Creek Management Routes
  app.get("/api/admin/creeks", requireAdmin, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const perPage = parseInt(req.query.perPage as string) || 50;
      const search = (req.query.search as string) || '';
      const offset = (page - 1) * perPage;

      const searchCondition = search ?
        or(
          sql`LOWER(${creeks.name}) LIKE ${'%' + search.toLowerCase() + '%'}`,
          sql`${creeks.usgsId} LIKE ${'%' + search + '%'}`
        ) :
        sql`1=1`;

      const [{ count }] = await db
        .select({ count: sql<number>`count(*)` })
        .from(creeks)
        .where(searchCondition);

      const paginatedCreeks = await db.query.creeks.findMany({
        where: searchCondition,
        with: {
          county: true,
        },
        orderBy: (creeks, { desc }) => [desc(creeks.createdAt)],
        limit: perPage,
        offset: offset
      });

      res.json({
        creeks: paginatedCreeks,
        total: Number(count),
        currentPage: page,
        totalPages: Math.ceil(Number(count) / perPage)
      });
    } catch (error) {
      console.error("Error fetching creeks:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.post("/api/admin/creeks", requireAdmin, async (req, res) => {
    try {
      const { usgsUrl } = req.body;
      const usgsId = usgsUrl.match(/monitoring-location\/(\d+)/)?.[1];

      if (!usgsId) {
        return res.status(400).send("Invalid USGS URL");
      }

      // Fetch USGS data
      const usgsResponse = await fetch(`https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${usgsId}&parameterCd=00065,00060`);
      const usgsData = await usgsResponse.json();

      const timeSeries = usgsData.value.timeSeries;
      const siteInfo = timeSeries[0]?.sourceInfo;

      if (!siteInfo) {
        return res.status(404).send("USGS site data not found");
      }

      // Extract values
      const gaugeHeight = timeSeries.find(ts => ts.variable.variableCode[0].value === "00065")
        ?.values[0]?.value[0]?.value;
      const discharge = timeSeries.find(ts => ts.variable.variableCode[0].value === "00060")
        ?.values[0]?.value[0]?.value;

      // Debug information
      const debugInfo = {
        usgsId,
        siteName: siteInfo.siteName,
        countyCode: siteInfo.siteProperty.find(p => p.name === "countyCd")?.value,
        timestamp: new Date(),
        gaugeHeight,
        discharge,
        coordinates: {
          latitude: siteInfo.geoLocation.geogLocation.latitude,
          longitude: siteInfo.geoLocation.geogLocation.longitude
        },
        rawTimeSeries: timeSeries,
      };

      console.log('USGS Debug Data:', JSON.stringify(debugInfo, null, 2));

      const [creek] = await db
        .insert(creeks)
        .values({
          usgsId,
          name: siteInfo.siteName,
          countyCode: siteInfo.siteProperty.find(p => p.name === "countyCd")?.value,
          lastReadTime: new Date(),
          lastReadHeight: gaugeHeight,
          lastReadDischarge: discharge,
          latitude: siteInfo.geoLocation.geogLocation.latitude,
          longitude: siteInfo.geoLocation.geogLocation.longitude,
          active: true,
        })
        .returning();

      res.json({ creek, debug: debugInfo });
    } catch (error) {
      console.error("Error creating creek:", error);
      res.status(500).send("Failed to create creek");
    }
  });

  app.put("/api/admin/creeks/:id", requireAdmin, async (req, res) => {
    try {
      const creekId = parseInt(req.params.id);
      if (isNaN(creekId)) {
        return res.status(400).send("Invalid creek ID");
      }

      const [updatedCreek] = await db
        .update(creeks)
        .set({
          ...req.body,
          countyId: req.body.countyId ? parseInt(req.body.countyId) : null,
          lastUpdated: new Date(),
        })
        .where(eq(creeks.id, creekId))
        .returning();

      if (!updatedCreek) {
        return res.status(404).send("Creek not found");
      }

      res.json(updatedCreek);
    } catch (error) {
      console.error("Error updating creek:", error);
      res.status(500).send("Failed to update creek");
    }
  });

  app.delete("/api/admin/creeks/:id", requireAdmin, async (req, res) => {
    try {
      const creekId = parseInt(req.params.id);
      if (isNaN(creekId)) {
        return res.status(400).send("Invalid creek ID");
      }

      await db.delete(creeks).where(eq(creeks.id, creekId));
      res.json({ message: "Creek deleted successfully" });
    } catch (error) {
      console.error("Error deleting creek:", error);
      res.status(500).send("Failed to delete creek");
    }
  });

  // Add this route to fetch counties for the dropdown
  app.get("/api/counties", async (_req, res) => {
    try {
      const allCounties = await db.query.counties.findMany({
        orderBy: (counties, { asc }) => [
          asc(counties.stateName),
          asc(counties.countyName)
        ],
      });
      res.json(allCounties);
    } catch (error) {
      console.error("Error fetching counties:", error);
      res.status(500).send("Internal server error");
    }
  });

  async function fetchYouTubeMetadata(videoId: string) {
    const API_KEY = process.env.YOUTUBE_API_KEY;
    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${API_KEY}`,
    );

    if (!response.ok) throw new Error("Failed to fetch YouTube data");

    const data = await response.json();
    if (!data.items?.[0]) throw new Error("Video not found");

    const snippet = data.items[0].snippet;
    return {
      title: snippet.title,
      description: snippet.description,
      thumbnailUrl:
        snippet.thumbnails.high?.url || snippet.thumbnails.default?.url,
    };
  }

  async function fetchTikTokMetadata(videoId: string) {
    try {
      // Fetch the TikTok video page
      const response = await fetch(
        `https://www.tiktok.com/oembed?url=https://www.tiktok.com/video/${videoId}`,
        {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
          },
        },
      );

      if (!response.ok) throw new Error("Failed to fetch TikTok data");

      const data = await response.json();
      return {
        title: data.title || "TikTok Video",
        description: data.author_name ? `Video by ${data.author_name}` : "",
        thumbnailUrl:
          data.thumbnail_url ||
          `https://www.tiktok.com/api/img/?itemId=${videoId}`,
      };
    } catch (error) {
      console.error("Error fetching TikTok metadata:", error);
      // Fallback to basic metadata if scraping fails
      return {
        title: "TikTok Video",
        description: "Video from TikTok",
        thumbnailUrl: `https://www.tiktok.com/api/img/?itemId=${videoId}`,
      };
    }
  }
  // Update the bulk import endpoint with better session handling and debugging
  app.post("/api/admin/creeks/bulk", requireAdmin, async (req, res) => {
    console.log("Bulk import request received with body:", req.body);

    try {
      const { sites } = req.body;

      if (!Array.isArray(sites)) {
        return res.status(400).json({
          error: "Invalid request format. Expected array of site IDs",
          received: sites
        });
      }

      console.log(`Starting import of ${sites.length} creeks:`, sites);

      const results = {
        success: [],
        failed: []
      };

      for (const siteId of sites) {
        try {
          console.log(`Processing site ${siteId}...`);

          // Check if creek already exists
          const [existingCreek] = await db
            .select()
            .from(creeks)
            .where(eq(creeks.usgsId, siteId))
            .limit(1);

          if (existingCreek) {
            console.log(`Creek ${siteId} already exists, skipping...`);
            results.failed.push({
              siteId,
              error: "Creek already exists"
            });
            continue;
          }

          // Fetch site info from USGS
          console.log(`Fetching USGS data for site ${siteId}...`);
          const response = await fetch(
            `https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${siteId}&parameterCd=00065,00060`
          );

          if (!response.ok) {
            throw new Error(`USGS API error: ${response.statusText}`);
          }

          const data = await response.json();
          const timeSeries = data.value.timeSeries;

          if (!timeSeries || timeSeries.length === 0) {
            throw new Error("No data available for site");
          }

          const siteInfo = timeSeries[0].sourceInfo;
          console.log(`Got USGS data for ${siteId}:`, siteInfo.siteName);

          // Create creek record
          const [creek] = await db.insert(creeks).values({
            usgsId: siteId,
            name: siteInfo.siteName,
            description: `USGS monitoring location ${siteId}`,
            latitude: String(siteInfo.geoLocation.geogLocation.latitude),
            longitude: String(siteInfo.geoLocation.geogLocation.longitude),
            lastUpdated: new Date(),
            metadata: data,
            active: true
          }).returning();

          console.log(`Successfully imported creek ${siteId}: ${creek.name}`);
          results.success.push({
            siteId,
            creekId: creek.id,
            name: creek.name
          });

        } catch (error) {
          console.error(`Error importing site ${siteId}:`, error);
          results.failed.push({
            siteId,
            error: error instanceof Error ? error.message : String(error)
          });
        }
      }

      console.log("Import complete. Results:", results);
      res.json(results);

    } catch (error) {
      console.error("Bulk import error:", error);
      res.status(500).json({
        error: "Failed to process bulk import",
        details: error instanceof Error ? error.message : String(error)
      });
    }
  });
  // Admin Dashboard Statistics Routes
  app.get("/api/admin/statistics/current", requireAdmin, async (_req, res) => {
    try {
      const today = new Date();
      const sevenDaysAgo = subDays(today, 7);
      const fourteenDaysAgo = subDays(today, 14);

      // Get current counts with proper COALESCE to handle nulls
      const [{ count: totalUsers }] = await db
        .select({ count: sql<number>`COALESCE(count(*)::integer, 0)` })
        .from(users);

      const [{ count: totalCasts }] = await db
        .select({ count: sql<number>`COALESCE(count(*)::integer, 0)` })
        .from(casts);

      const [{ count: totalCreators }] = await db
        .select({ count: sql<number>`COALESCE(count(*)::integer, 0)` })
        .from(creators);

      const [{ count: totalCollections }] = await db
        .select({ count: sql<number>`COALESCE(count(*)::integer, 0)` })
        .from(collections);

      const [{ count: totalComments }] = await db
        .select({ count: sql<number>`COALESCE(count(*)::integer, 0)` })
        .from(comments);

      // Get total likes with proper COALESCE
      const [{ sum: totalLikes }] = await db
        .select({
          sum: sql<number>`COALESCE(sum(COALESCE(${casts.likes}, 0)), 0)::integer`
        })
        .from(casts);

      // Get active users from the last 7 days with proper date handling
      const [{ count: activeUsers }] = await db
        .select({
          count: sql<number>`COALESCE(count(DISTINCT user_id)::integer, 0)`
        })
        .from(sql`(
          SELECT user_id FROM ${comments} 
          WHERE created_at > ${sevenDaysAgo}::timestamp
          UNION
          SELECT user_id FROM ${casts} 
          WHERE created_at > ${sevenDaysAgo}::timestamp
        ) as active`);

      // Calculate engagement rate
      const engagementRate = totalUsers > 0 
        ? ((activeUsers / totalUsers) * 100).toFixed(1) 
        : "0.0";

      // Get 7-day historical data with proper date handling
      const sevenDayData = await db
        .select({
          users: sql<number>`count(*)::integer`,
          casts: sql<number>`count(DISTINCT ${casts.id})::integer`,
          creators: sql<number>`count(DISTINCT ${creators.id})::integer`,
        })
        .from(users)
        .where(sql`${users.createdAt} < ${sevenDaysAgo}::timestamp`);

      // Get 14-day historical data with proper date handling
      const fourteenDayData = await db
        .select({
          users: sql<number>`count(*)::integer`,
          casts: sql<number>`count(DISTINCT ${casts.id})::integer`,
          creators: sql<number>`count(DISTINCT ${creators.id})::integer`,
        })
        .from(users)
        .where(sql`${users.createdAt} < ${fourteenDaysAgo}::timestamp`);

      const sevenDayStats = sevenDayData[0] || { users: 0, casts: 0, creators: 0 };
      const fourteenDayStats = fourteenDayData[0] || { users: 0, casts: 0, creators: 0 };

      // Calculate growth with proper null handling
      const sevenDayGrowth = {
        users: totalUsers - sevenDayStats.users,
        casts: totalCasts - sevenDayStats.casts,
        creators: totalCreators - sevenDayStats.creators,
      };

      const fourteenDayGrowth = {
        users: totalUsers - fourteenDayStats.users,
        casts: totalCasts - fourteenDayStats.casts,
        creators: totalCreators - fourteenDayStats.creators,
      };

      // Get top categories with proper null handling
      const topCategoriesResult = await db
        .select({
          name: sql<string>`COALESCE(${categories.name}, 'Uncategorized')`,
          count: sql<number>`count(*)::integer`
        })
        .from(casts)
        .leftJoin(categories, eq(casts.categoryId, categories.id))
        .groupBy(categories.name)
        .orderBy(sql`count(*) desc`)
        .limit(5);

      const topCategories = topCategoriesResult.reduce((acc, { name, count }) => {
        acc[name] = count;
        return acc;
      }, {} as Record<string, number>);

      // Store current statistics with proper date handling
      await db
        .insert(statistics)
        .values({
          date: sql`${today}::date`,
          totalUsers,
          totalCasts,
          totalCreators,
          totalCollections,
          totalComments,
          totalLikes,
          activeUsers,
          topCategories,
        })
        .onConflictDoUpdate({
          target: [statistics.date],
          set: {
            totalUsers,
            totalCasts,
            totalCreators,
            totalCollections,
            totalComments,
            totalLikes,
            activeUsers,
            topCategories,
            createdAt: sql`CURRENT_TIMESTAMP`,
          },
        });

      // Get historical data with proper date handling
      const historicalStats = await db
        .select({
          date: sql<string>`to_char(${statistics.date}, 'YYYY-MM-DD')`,
          totalUsers: statistics.totalUsers,
          totalCasts: statistics.totalCasts,
          totalCreators: statistics.totalCreators,
          totalCollections: statistics.totalCollections,
          totalComments: statistics.totalComments,
          totalLikes: statistics.totalLikes,
          activeUsers: statistics.activeUsers,
        })
        .from(statistics)
        .where(sql`${statistics.date} > ${fourteenDaysAgo}::date`)
        .orderBy(statistics.date);

      res.json({
        current: {
          totalUsers,
          totalCasts,
          totalCreators,
          totalCollections,
          totalComments,
          totalLikes,
          activeUsers,
          engagementRate,
          topCategories,
          sevenDayGrowth,
          fourteenDayGrowth,
        },
        historical: historicalStats.length > 0 ? historicalStats : [{
          date: format(today, 'yyyy-MM-dd'),
          totalUsers,
          totalCasts,
          totalCreators,
          totalCollections,
          totalComments,
          totalLikes,
          activeUsers,
        }],
      });
    } catch (error) {
      console.error("Error fetching admin statistics:", error);
      res.status(500).json({
        error: "Failed to fetch statistics",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Rest of the code remains unchanged

}