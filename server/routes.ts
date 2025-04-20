import type { Express } from "express";
import { type Server } from "http";
import { createServer, type Server as HTTPServer } from "http";
import { db } from "@db";
import roadmapRoutes from "./routes/roadmap";
import adminEmailRoutes from "./routes/admin-email";
import authRoutes from "./routes/auth";
import emailDiagnosticsRoutes from "./routes/email-diagnostics";
import creekRoutes from "./routes/creek-routes";
import weatherRoutes from "./routes/weather-routes";
import featuredCastsRoutes from "./routes/featured-casts";
import siteNotificationRoutes from "./routes/site-notifications";
// Tutorial routes are now directly integrated in this file
import {
  casts,
  creators,
  categories,
  comments,
  collections,
  collectionItems,
  collectionFollows,
  creatorFollowers,
  users,
  menuItems,
  creeks,
  counties,
  permissions,
  blogCategories,
  blogs,
  blogPermissions,
  featurePermissions,
  bassCoinsTransactions,
  bassCoinsFeatureRewards,
  siteSettings,
  notifications,
  commentVotes,
  awardTypes,
  awards
} from "@db/schema";

import {
  tutorials,
  tutorialSteps,
  userTutorialProgress,
  bassCoinsAchievements,
  bassCoinsLeaderboard,
  userAchievements,
  bassCoinsFeatureStats,
  creatorVerificationRequests,
  type Tutorial,
  type TutorialStep,
  type UserTutorialProgress,
  type CreatorVerificationRequest
} from "@shared/schema";

import { checkPermission } from "./middleware/check-permission";
import { eq, and, ne, like, sql, or, inArray, asc, desc } from "drizzle-orm";
import { setupAuth, crypto } from "./auth";
import { setupAuthentication } from "./auth/index";
import multer from "multer";

// Export both the original and renamed function for compatibility
export { registerRoutes as setupRoutes };
import { randomBytes } from "crypto";
import path from "path";
import fs from "fs/promises";
import express from "express";
import { statistics } from "@db/schema";
import { startOfDay, subDays } from "date-fns";
import { format } from "date-fns";

function extractVideoId(url: string): { platform: string, id: string } | null {
  try {
    if (!url) return null;

    const cleanUrl = url.trim();
    if (!cleanUrl) return null;

    const urlObj = new URL(cleanUrl);

    // YouTube
    if (urlObj.hostname.includes('youtube.com') || urlObj.hostname.includes('youtu.be')) {
      // Handle YouTube shorts
      if (urlObj.hostname.includes('youtube.com') && urlObj.pathname.includes('/shorts/')) {
        const shortsId = urlObj.pathname.split('/shorts/')[1]?.split('?')[0];
        return shortsId ? { platform: 'youtube', id: shortsId } : null;
      } 
      // Handle regular YouTube
      else if (urlObj.hostname.includes('youtube.com')) {
        const id = urlObj.searchParams.get('v');
        return id ? { platform: 'youtube', id } : null;
      } 
      // Handle youtu.be short links
      else {
        const id = urlObj.pathname.slice(1);
        return id ? { platform: 'youtube', id } : null;
      }
    }

    // TikTok
    if (urlObj.hostname.includes('tiktok.com')) {
      const matches = cleanUrl.match(/video\/(\d+)/);
      if (matches && matches[1]) {
        return { platform: 'tiktok', id: matches[1] };
      }
    }

    return null;
  } catch (e) {
    console.error('URL parsing error:', e);
    return null;
  }
}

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

// Helper function to safely get bass coins balance
async function getBassCoinsBalance(userId: number): Promise<number> {
  try {
    const balanceResult = await db.execute(sql`
      SELECT COALESCE(SUM(CASE 
        WHEN transaction_type = 'awarded' OR transaction_type = 'earned' THEN amount::numeric
        WHEN transaction_type = 'spent' THEN -amount::numeric
        ELSE 0
      END), 0) as sum
      FROM bass_coins_transactions
      WHERE user_id = ${userId}
    `);

    // PostgreSQL returns rows, access them safely with fallbacks
    return parseFloat(
      balanceResult.rows && balanceResult.rows[0] ? 
      balanceResult.rows[0].sum || '0' : '0'
    );
  } catch (error) {
    console.error("Error getting bass coins balance:", error);
    return 0; // Default to 0 in case of error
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
  // Use the new modular authentication system if the new module is available
  setupAuthentication(app).catch(error => {
    console.error('Error setting up new authentication module:', error);
    console.log('Falling back to legacy authentication module');
    setupAuth(app);
  });

  // Add maintenance mode middleware after auth setup but before routes
  app.use(async (req, res, next) => {
    // Skip maintenance check for all development assets and essential endpoints
    if (
      req.path.startsWith("/@") || // Vite dev server routes
      req.path.startsWith("/node_modules/") ||
      req.path.includes(".hot-update.") ||
      req.path.startsWith("/src/") || // Vite source maps
      req.path.startsWith("/assets/") ||
      req.path === "/api/admin/site-settings" ||
      req.path === "/maintenance" ||
      req.path === "/login" ||
      req.path.endsWith(".js") ||
      req.path.endsWith(".css") ||
      req.path.endsWith(".json") ||
      req.path.endsWith(".ico") ||
      req.path.endsWith(".png") ||
      req.path.endsWith(".svg") ||
      req.path.includes("@vite/client") ||
      req.path.includes("@fs/")
    ) {
      return next();
    }

    try {
      // Allow admins to bypass maintenance mode
      if (req.user?.isAdmin) {
        return next();
      }

      const [settings] = await db
        .select()
        .from(siteSettings)
        .orderBy(sql`id desc`)
        .limit(1);

      if (settings?.maintenanceMode) {
        // Handle API requests
        if (req.path.startsWith("/api/")) {
          return res.status(503).json({
            error: "Site is under maintenance",
            message: settings.maintenanceMessage || "Site is under maintenance",
          });
        }

        // Redirect all other requests to maintenance page
        if (req.path !== "/maintenance") {
          return res.redirect("/maintenance");
        }
      }

      next();
    } catch (error) {
      console.error("Error checking maintenance mode:", error);
      next();
    }
  });

  // Site settings routes
  app.get("/api/admin/site-settings", async (req, res) => {
    try {
      const [settings] = await db
        .select()
        .from(siteSettings)
        .orderBy(sql`id desc`)
        .limit(1);

      res.json(settings || { maintenanceMode: false });
    } catch (error) {
      console.error("Error fetching site settings:", error);
      res.status(500).send("Failed to fetch site settings");
    }
  });

  app.put("/api/admin/site-settings", checkPermission("feature", "manage-site-settings"), async (req, res) => {
    try {
      const [settings] = await db
        .insert(siteSettings)
        .values(req.body)
        .returning();

      res.json(settings);
    } catch (error) {
      console.error("Error updating site settings:", error);
      res.status(500).send("Failed to update site settings");
    }
  });

  // Collection routes
  app.delete("/api/collections/:collectionId", async (req, res) => {
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const collectionId = parseInt(req.params.collectionId);
      if (isNaN(collectionId)) {
        return res.status(400).send("Invalid collection ID");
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

      // Start a transaction to delete follows, items, and the collection
      await db.transaction(async (tx) => {
        // Delete collection follows first
        await tx
          .delete(collectionFollows)
          .where(eq(collectionFollows.collectionId, collectionId));

        // Delete collection items
        await tx
          .delete(collectionItems)
          .where(eq(collectionItems.collectionId, collectionId));

        // Finally delete the collection
        await tx.delete(collections).where(eq(collections.id, collectionId));
      });

      res.json({ message: "Collection deleted successfully" });
    } catch (error) {
      console.error("Error deleting collection:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.get("/api/collections", async (req, res) => {
    if (!req.user?.id || req.user.id === -1) {
      return res.status(401).json({
        error: "Authentication Required",
        message: "Please sign in to view collections"
      });
    }

    try {
      const showAll = req.query.all === "true";
      const showFollowing = req.query.following === "true";

      // Base query for collections - respect privacy settings
      let collectionsQuery = db.query.collections.findMany({
        where: showAll
          ? or(
              // Show all public collections
              eq(collections.isPublic, true),
              // And user's own collections regardless of privacy
              eq(collections.userId, req.user.id)
            )
          : showFollowing
            ? undefined // For following, we'll filter after query
            : eq(collections.userId, req.user.id), // For "my collections", show all
        with: {
          items: {
            with: {
              cast: true,
            },
          },
          owner: true,
        },
        orderBy: (collections, { desc }) => [desc(collections.updatedAt)],
      });

      const userCollections = await collectionsQuery;

      // Get user's followed collections
      const userFollows = await db
        .select()
        .from(collectionFollows)
        .where(eq(collectionFollows.userId, req.user.id));

      // If showing only followed collections, filter the results
      // Make sure to only show collections that are public or owned by the user
      let filteredCollections = userCollections;
      if (showFollowing) {
        filteredCollections = userCollections.filter((collection) =>
          userFollows.some((follow) => follow.collectionId === collection.id) && 
          (collection.isPublic || collection.userId === req.user.id)
        );
      }

      // Add isFollowing flag to each collection
      const collectionsWithFollowStatus = filteredCollections.map(
        (collection) => ({
          ...collection,
          isFollowing: userFollows.some(
            (follow) => follow.collectionId === collection.id,
          ),
        }),
      );

      res.json(collectionsWithFollowStatus);
    } catch (error) {
      console.error("Error fetching collections:", error);
      res.status(500).send("Internal server error");
    }
  });

  // Get a single collection by ID
  app.get("/api/collections/:id", async (req, res) => {
    if (!req.user?.id || req.user.id === -1) {
      return res.status(401).json({
        error: "Authentication Required",
        message: "Please sign in to view this collection"
      });
    }

    try {
      const collectionId = parseInt(req.params.id);
      if (isNaN(collectionId)) {
        return res.status(400).json({ error: "Invalid collection ID" });
      }

      // Get the collection
      const [collection] = await db.query.collections.findMany({
        where: eq(collections.id, collectionId),
        with: {
          items: {
            with: {
              cast: {
                with: {
                  creator: true,
                }
              },
            },
            orderBy: (items, { desc }) => [desc(items.id)],
          },
          owner: true,
        },
        limit: 1,
      });

      if (!collection) {
        return res.status(404).json({ error: "Collection not found" });
      }

      // Check if the user has permission to view this collection
      // User can view if:
      // 1. Collection is public
      // 2. User is the owner of the collection
      if (!collection.isPublic && collection.userId !== req.user.id) {
        return res.status(403).json({ error: "You don't have permission to view this private collection" });
      }

      // Get whether user is following this collection
      const [userFollow] = await db
        .select()
        .from(collectionFollows)
        .where(
          and(
            eq(collectionFollows.collectionId, collectionId),
            eq(collectionFollows.userId, req.user.id)
          )
        )
        .limit(1);

      const collectionWithStatus = {
        ...collection,
        isFollowing: !!userFollow,
        isOwner: collection.userId === req.user.id,
      };

      res.json(collectionWithStatus);
    } catch (error) {
      console.error("Error fetching collection:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Collection follow endpoints
  // Updated GET endpoint for permissions
  app.get("/api/admin/permissions", async (req, res) => {
    try {
      const type = req.query.type as string;
      const whereClause = type ? eq(permissions.type, type) : undefined;

      const allPermissions = await db.query.permissions.findMany({
        where: whereClause,
        orderBy: (permissions, { asc }) => [asc(permissions.name)],
      });

      // Transform permissions to include proper Bass Coins fields
      const transformedPermissions = allPermissions.map((permission) => ({
        ...permission,
        // Ensure Bass Coins fields are properly formatted for the frontend
        bassCoinsEnabled: Boolean(permission.bassCoinsEnabled),
        defaultReward: permission.defaultReward
          ? Number(permission.defaultReward)
          : null,
        minReward: permission.minReward ? Number(permission.minReward) : null,
        maxReward: permission.maxReward ? Number(permission.maxReward) : null,
        cooldownMinutes: permission.cooldownMinutes || 0,
        dailyLimit: permission.dailyLimit || 0,
        weeklyLimit: permission.weeklyLimit || 0,
        monthlyLimit: permission.monthlyLimit || 0,
      }));

      res.json(transformedPermissions);
    } catch (error) {
      console.error("Error fetching permissions:", error);
      res.status(500).send("Failed to fetch permissions");
    }
  });

  // Add PUT endpoint for updating permissions with Bass Coins configuration
  app.put("/api/admin/permissions/:id", checkPermission("feature", "manage-permissions"), async (req, res) => {
    try {
      const permissionId = parseInt(req.params.id);
      if (isNaN(permissionId)) {
        return res.status(400).send("Invalid permission ID");
      }

      // Only update the fields that are actually provided in the request
      const updateFields = { ...req.body };
      delete updateFields.id; // Remove id from update payload

      const [permission] = await db
        .update(permissions)
        .set(updateFields)
        .where(eq(permissions.id, permissionId))
        .returning();

      if (!permission) {
        return res.status(404).send("Permission not found");
      }

      res.json(permission);
    } catch (error) {
      console.error("Error updating permission:", error);
      res.status(500).send("Failed to update permission");
    }
  });

  app.post("/api/collections/:collectionId/follows", 
    checkPermission('feature', 'follow_collection'),
    async (req, res) => {
    if (!req.user?.id || req.user.id === -1) {
      return res.status(401).json({
        error: "Authentication Required",
        message: "Please sign in to follow collections"
      });
    }

    try {
      const collectionId = parseInt(req.params.collectionId);
      if (isNaN(collectionId)) {
        return res.status(400).send("Invalid collection ID");
      }

      // Check if collection exists and get owner info
      const [collection] = await db.query.collections.findMany({
        where: eq(collections.id, collectionId),
        with: {
          user: true,
        },
        limit: 1,
      });

      if (!collection) {
        return res.status(404).send("Collection not found");
      }

      // Check if already following
      const [existingFollow] = await db
        .select()
        .from(collectionFollows)
        .where(
          and(
            eq(collectionFollows.collectionId, collectionId),
            eq(collectionFollows.userId, req.user.id),
          ),
        )
        .limit(1);

      if (existingFollow) {
        return res.status(400).send("Already following this collection");
      }

      // Create follow
      const [follow] = await db
        .insert(collectionFollows)
        .values({
          userId: req.user.id,
          collectionId,
        })
        .returning();

      // Create notification for collection owner
      if (collection.userId !== req.user.id) {
        // Don't notify if user follows their own collection
        await db.insert(notifications).values({
          userId: collection.userId,
          type: "collection_follow",
          message: `${req.user.username} started following your collection "${collection.name}"`,
          metadata: {
            collectionId: collection.id,
            followerUsername: req.user.username,
            followerAvatarUrl: req.user.avatarUrl,
          },
        });
      }

      res.json(follow);
    } catch (error) {
      console.error("Error following collection:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.delete("/api/collections/:collectionId/follows",
    checkPermission('feature', 'follow_collection'),
    async (req, res) => {
    if (!req.user?.id || req.user.id === -1) {
      return res.status(401).json({
        error: "Authentication Required",
        message: "Please sign in to unfollow collections"
      });
    }

    try {
      const collectionId = parseInt(req.params.collectionId);
      if (isNaN(collectionId)) {
        return res.status(400).send("Invalid collection ID");
      }

      await db
        .delete(collectionFollows)
        .where(
          and(
            eq(collectionFollows.collectionId, collectionId),
            eq(collectionFollows.userId, req.user.id),
          ),
        );

      res.json({ message: "Unfollowed successfully" });
    } catch (error) {
      console.error("Error unfollowing collection:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.post("/api/collections", async (req, res) => {
    if (!req.user?.id || req.user.id === -1) {
      return res.status(401).json({
        error: "Authentication Required",
        message: "Please sign in to create collections"
      });
    }

    try {
      // Start a transaction
      const result = await db.transaction(async (tx) => {
        // Check if user already has any collections
        const [userCollections] = await tx
          .select({ count: sql<number>`count(*)` })
          .from(collections)
          .where(eq(collections.userId, req.user.id));

        // Check if this is their first collection and they haven't received the bonus
        const [user] = await tx
          .select()
          .from(users)
          .where(eq(users.id, req.user.id))
          .limit(1);

        const isFirstCollection =
          userCollections.count === 0 && !user.firstCollectionBonusReceived;

        // Create the collection
        const [collection] = await tx
          .insert(collections)
          .values({
            ...req.body,
            userId: req.user.id,
          })
          .returning();

        if (isFirstCollection) {
          // Award Bass Coins bonus
          await tx.insert(bassCoinsTransactions).values({
            userId: req.user.id,
            amount: 500,
            description: "First collection bonus!",
            transactionType: "awarded",
          });

          // Mark the bonus as received
          await tx
            .update(users)
            .set({ firstCollectionBonusReceived: true })
            .where(eq(users.id, req.user.id));
        }

        return { collection, isFirstCollection };
      });

      res.json({
        ...result.collection,
        isFirstCollectionBonus: result.isFirstCollection,
      });
    } catch (error) {
      console.error("Error creating collection:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.delete(
    "/api/collections/:collectionId/items/:castId",
    async (req, res) => {
      if (!req.user?.id || req.user.id === -1) {
        return res.status(401).json({
          error: "Authentication Required",
          message: "Please sign in to remove items from collections"
        });
      }

      try {
        const collectionId = parseInt(req.params.collectionId);
        const castId = parseInt(req.params.castId);

        if (isNaN(collectionId) || isNaN(castId)) {
          return res.status(400).send("Invalid collection or cast ID");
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

        await db
          .delete(collectionItems)
          .where(
            and(
              eq(collectionItems.collectionId, collectionId),
              eq(collectionItems.castId, castId),
            ),
          );

        res.json({ message: "Item removed from collection" });
      } catch (error) {
        console.error("Error removing item from collection:", error);
        res.status(500).send("Internal server error");
      }
    },
  );

  app.post("/api/collections/:collectionId/items", async (req, res) => {
    if (!req.user?.id || req.user.id === -1) {
      return res.status(401).json({
        error: "Authentication Required",
        message: "Please sign in to add items to collections"
      });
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

  app.post("/api/admin/permissions", checkPermission("feature", "manage-permissions"), async (req, res) => {
    try {
      const {
        name,
        description,
        type,
        selectionMode,
        adminAccess = true,
        creatorAccess = false,
        userAccess = false,
        guestAccess = false,
        bassCoinsEnabled = false,
        defaultReward,
        minReward,
        maxReward,
        cooldownMinutes,
        dailyLimit,
        weeklyLimit,
        monthlyLimit,
      } = req.body;

      // Validate permission name format
      const nameRegex = /^[a-z0-9_-]+$/;
      if (!nameRegex.test(name)) {
        return res.status(400).send("Permission name can only contain lowercase letters, numbers, underscores, and hyphens");
      }

      // Check for duplicate permission names
      const [existingPermission] = await db
        .select()
        .from(permissions)
        .where(eq(permissions.name, name))
        .limit(1);

      if (existingPermission) {
        return res.status(400).send("Permission with this name already exists");
      }

      // Create the permission
      const [permission] = await db
        .insert(permissions)
        .values({
          name,
          description: description || null,
          type,
          adminAccess,
          creatorAccess,
          userAccess,
          guestAccess,
          bassCoinsEnabled,
          defaultReward: defaultReward?.toString() || null,
          minReward: minReward?.toString() || null,
          maxReward: maxReward?.toString() || null,
          cooldownMinutes: cooldownMinutes || 0,
          dailyLimit: dailyLimit || 0,
          weeklyLimit: weeklyLimit || 0,
          monthlyLimit: monthlyLimit || 0,
        })
        .returning();

      res.json(permission);
    } catch (error) {
      console.error("Error creating permission:", error);
      res.status(500).send("Failed to create permission");
    }
  });

  app.post("/api/admin/categories", checkPermission("feature", "manage-categories"), async (req, res) => {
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

  app.put("/api/admin/categories/:id", checkPermission("feature", "manage-categories"), async (req, res) => {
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

  app.delete("/api/admin/categories/:id", checkPermission("feature", "manage-categories"), async (req, res) => {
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

  // Track Cast View and Click-through events
  app.post("/api/casts/track", async (req, res) => {
    try {
      const { castId, eventType } = req.body;

      if (!castId || !eventType) {
        return res.status(400).json({ error: "Missing required parameters" });
      }

      // Verify the cast exists
      const cast = await db.select().from(casts).where(eq(casts.id, castId)).limit(1);

      if (cast.length === 0) {
        return res.status(404).json({ error: "Cast not found" });
      }

      // Update view or click-through count
      if (eventType === "view") {
        await db.update(casts)
          .set({ 
            views: sql`COALESCE(views, 0) + 1`
          })
          .where(eq(casts.id, castId));
      } else if (eventType === "click-through") {
        await db.update(casts)
          .set({ 
            clickThroughs: sql`COALESCE(click_throughs, 0) + 1`
          })
          .where(eq(casts.id, castId));
      } else {
        return res.status(400).json({ error: "Invalid event type" });
      }

      return res.json({ success: true });
    } catch (error) {
      console.error("Error tracking cast event:", error);
      return res.status(500).json({ error: "An error occurred while tracking cast event" });
    }
  });

  app.get("/api/casts", async (req, res) => {
    const sort = (req.query.sort as string) || "random";
    const allCasts = await db.query.casts.findMany({
      with: {
        creator: true,
        category: true,
      },
      orderBy: (casts, { asc, desc }) =>
          sort === "newest" ? desc(casts.createdAt) :
          sort === "oldest" ? asc(casts.createdAt) :
          sort === "popular" ? desc(casts.views) :
          desc(sql`RANDOM()`),
    });
    res.json(allCasts);
  });

  app.get("/api/casts/:id", async (req, res) => {
    try {
      const castId = parseInt(req.params.id);
      if (isNaN(castId)) {
        return res.status(400).json({ error: "Invalid cast ID" });
      }

      const [cast] = await db.query.casts.findMany({
        where: eq(casts.id, castId),
        with: {
          creator: true,
          category: true,
          comments: {
            with: {
              user: true,
            },
            orderBy: (comments, { desc }) => desc(comments.createdAt),
          },
        },
        limit: 1,
      });

      if (!cast) {
        return res.status(404).json({ error: "Cast not found" });
      }

      // Increment view count
      await db.update(casts)
        .set({ views: sql`COALESCE(views, 0) + 1` })
        .where(eq(casts.id, castId));

      res.json(cast);
    } catch (error) {
      console.error("Error fetching cast:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/casts", checkPermission("feature", "create-cast"), async (req, res) => {
    try {
      const [cast] = await db
        .insert(casts)
        .values({
          ...req.body,
          userId: req.user.id,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      res.json(cast);
    } catch (error) {
      console.error("Error creating cast:", error);
      res.status(500).send("Failed to create cast");
    }
  });

  app.put("/api/casts/:id", checkPermission("feature", "update-cast"), async (req, res) => {
    try {
      const castId = parseInt(req.params.id);
      if (isNaN(castId)) {
        return res.status(400).send("Invalid cast ID");
      }

      const updateFields = { ...req.body, updatedAt: new Date() };
      delete updateFields.id; // Remove id from update payload

      const [cast] = await db
        .update(casts)
        .set(updateFields)
        .where(eq(casts.id, castId))
        .returning();

      if (!cast) {
        return res.status(404).send("Cast not found");
      }

      res.json(cast);
    } catch (error) {
      console.error("Error updating cast:", error);
      res.status(500).send("Failed to update cast");
    }
  });

  app.delete("/api/casts/:id", checkPermission("feature", "delete-cast"), async (req, res) => {
    try {
      const castId = parseInt(req.params.id);
      if (isNaN(castId)) {
        return res.status(400).send("Invalid cast ID");
      }

      await db.delete(casts).where(eq(casts.id, castId));
      res.json({ message: "Cast deleted successfully" });
    } catch (error) {
      console.error("Error deleting cast:", error);
      res.status(500).send("Failed to delete cast");
    }
  });

  // Comment Management Routes
  app.post("/api/casts/:castId/comments", async (req, res) => {
    try {
      const castId = parseInt(req.params.castId);
      if (isNaN(castId)) {
        return res.status(400).send("Invalid cast ID");
      }

      const [comment] = await db
        .insert(comments)
        .values({
          ...req.body,
          userId: req.user.id,
          castId,
          createdAt: new Date(),
        })
        .returning();

      res.json(comment);
    } catch (error) {
      console.error("Error creating comment:", error);
      res.status(500).send("Failed to create comment");
    }
  });

  app.get("/api/casts/:castId/comments", async (req, res) => {
    try {
      const castId = parseInt(req.params.castId);
      if (isNaN(castId)) {
        return res.status(400).send("Invalid cast ID");
      }

      const allComments = await db.query.comments.findMany({
        where: eq(comments.castId, castId),
        with: {
          user: true,
        },
        orderBy: (comments, { desc }) => desc(comments.createdAt),
      });
      res.json(allComments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).send("Failed to fetch comments");
    }
  });

  app.put("/api/comments/:id", checkPermission("feature", "update-comment"), async (req, res) => {
    try {
      const commentId = parseInt(req.params.id);
      if (isNaN(commentId)) {
        return res.status(400).send("Invalid comment ID");
      }

      const updateFields = { ...req.body, updatedAt: new Date() };
      delete updateFields.id; // Remove id from update payload

      const [comment] = await db
        .update(comments)
        .set(updateFields)
        .where(eq(comments.id, commentId))
        .returning();

      if (!comment) {
        return res.status(404).send("Comment not found");
      }

      res.json(comment);
    } catch (error) {
      console.error("Error updating comment:", error);
      res.status(500).send("Failed to update comment");
    }
  });

  app.delete("/api/comments/:id", checkPermission("feature", "delete-comment"), async (req, res) => {
    try {
      const commentId = parseInt(req.params.id);
      if (isNaN(commentId)) {
        return res.status(400).send("Invalid comment ID");
      }

      await db.delete(comments).where(eq(comments.id, commentId));
      res.json({ message: "Comment deleted successfully" });
    } catch (error) {
      console.error("Error deleting comment:", error);
      res.status(500).send("Failed to delete comment");
    }
  });

  // Creator Verification Routes
  app.post("/api/creators/verification", async (req, res) => {
    try {
      const [verificationRequest] = await db
        .insert(creatorVerificationRequests)
        .values({
          ...req.body,
          userId: req.user.id,
          createdAt: new Date(),
        })
        .returning();

      res.json(verificationRequest);
    } catch (error) {
      console.error("Error creating verification request:", error);
      res.status(500).send("Failed to create verification request");
    }
  });

  app.get("/api/creators/verification/:id", checkPermission("feature", "manage-creator-verification"), async (req, res) => {
    try {
      const verificationRequestId = parseInt(req.params.id);
      if (isNaN(verificationRequestId)) {
        return res.status(400).send("Invalid verification request ID");
      }

      const [verificationRequest] = await db
        .select()
        .from(creatorVerificationRequests)
        .where(eq(creatorVerificationRequests.id, verificationRequestId))
        .limit(1);

      if (!verificationRequest) {
        return res.status(404).send("Verification request not found");
      }

      res.json(verificationRequest);
    } catch (error) {
      console.error("Error fetching verification request:", error);
      res.status(500).send("Failed to fetch verification request");
    }
  });

  app.put("/api/creators/verification/:id", checkPermission("feature", "manage-creator-verification"), async (req, res) => {
    try {
      const verificationRequestId = parseInt(req.params.id);
      if (isNaN(verificationRequestId)) {
        return res.status(400).send("Invalid verification request ID");
      }

      const updateFields = { ...req.body, updatedAt: new Date() };
      delete updateFields.id; // Remove id from update payload

      const [verificationRequest] = await db
        .update(creatorVerificationRequests)
        .set(updateFields)
        .where(eq(creatorVerificationRequests.id, verificationRequestId))
        .returning();

      if (!verificationRequest) {
        return res.status(404).send("Verification request not found");
      }

      res.json(verificationRequest);
    } catch (error) {
      console.error("Error updating verification request:", error);
      res.status(500).send("Failed to update verification request");
    }
  });


  // Tutorial Routes
  app.post("/api/admin/tutorials", checkPermission("feature", "manage-tutorials"), async (req, res) => {
    try {
      const [tutorial] = await db
        .insert(tutorials)
        .values({
          ...req.body,
          createdAt: new Date(),
        })
        .returning();

      res.json(tutorial);
    } catch (error) {
      console.error("Error creating tutorial:", error);
      res.status(500).send("Failed to create tutorial");
    }
  });

  app.get("/api/admin/tutorials", checkPermission("feature", "manage-tutorials"), async (req, res) => {
    try {
      const allTutorials = await db.query.tutorials.findMany({
        with: {
          steps: {
            orderBy: (tutorialSteps, { asc }) => [asc(tutorialSteps.order)],
          },
        },
        orderBy: (tutorials, { asc }) => [asc(tutorials.title)],
      });
      res.json(allTutorials);
    } catch (error) {
      console.error("Error fetching tutorials:", error);
      res.status(500).send("Failed to fetch tutorials");
    }
  });

  app.put("/api/admin/tutorials/:id", checkPermission("feature", "manage-tutorials"), async (req, res) => {
    try {
      const tutorialId = parseInt(req.params.id);
      if (isNaN(tutorialId)) {
        return res.status(400).send("Invalid tutorial ID");
      }

      const updateFields = { ...req.body, updatedAt: new Date() };
      delete updateFields.id; // Remove id from update payload

      const [tutorial] = await db
        .update(tutorials)
        .set(updateFields)
        .where(eq(tutorials.id, tutorialId))
        .returning();

      if (!tutorial) {
        return res.status(404).send("Tutorial not found");
      }

      res.json(tutorial);
    } catch (error) {
      console.error("Error updating tutorial:", error);
      res.status(500).send("Failed to update tutorial");
    }
  });

  app.delete("/api/admin/tutorials/:id", checkPermission("feature", "manage-tutorials"), async (req, res) => {
    try {
      const tutorialId = parseInt(req.params.id);
      if (isNaN(tutorialId)) {
        return res.status(400).send("Invalid tutorial ID");
      }

      await db.delete(tutorials).where(eq(tutorials.id, tutorialId));
      res.json({ message: "Tutorial deleted successfully" });
    } catch (error) {
      console.error("Error deleting tutorial:", error);
      res.status(500).send("Failed to delete tutorial");
    }
  });

  app.post("/api/admin/tutorials/:tutorialId/steps", checkPermission("feature", "manage-tutorials"), async (req, res) => {
    try {
      const tutorialId = parseInt(req.params.tutorialId);
      if (isNaN(tutorialId)) {
        return res.status(400).send("Invalid tutorial ID");
      }

      const [step] = await db
        .insert(tutorialSteps)
        .values({
          ...req.body,
          tutorialId,
          createdAt: new Date(),
        })
        .returning();

      res.json(step);
    } catch (error) {
      console.error("Error creating tutorial step:", error);
      res.status(500).send("Failed to create tutorial step");
    }
  });

  app.put("/api/admin/tutorials/:tutorialId/steps/:id", checkPermission("feature", "manage-tutorials"), async (req, res) => {
    try {
      const stepId = parseInt(req.params.id);
      if (isNaN(stepId)) {
        return res.status(400).send("Invalid step ID");
      }

      const updateFields = { ...req.body, updatedAt: new Date() };
      delete updateFields.id; // Remove id from update payload

      const [step] = await db
        .update(tutorialSteps)
        .set(updateFields)
        .where(eq(tutorialSteps.id, stepId))
        .returning();

      if (!step) {
        return res.status(404).send("Step not found");
      }

      res.json(step);
    } catch (error) {
      console.error("Error updating tutorial step:", error);
      res.status(500).send("Failed to update tutorial step");
    }
  });

  app.delete("/api/admin/tutorials/:tutorialId/steps/:id", checkPermission("feature", "manage-tutorials"), async (req, res) => {
    try {
      const stepId = parseInt(req.params.id);
      if (isNaN(stepId)) {
        return res.status(400).send("Invalid step ID");
      }

      await db.delete(tutorialSteps).where(eq(tutorialSteps.id, stepId));
      res.json({ message: "Step deleted successfully" });
    } catch (error) {
      console.error("Error deleting tutorial step:", error);
      res.status(500).send("Failed to delete tutorial step");
    }
  });

  // User Tutorial Progress Routes
  app.post("/api/tutorials/:tutorialId/progress", async (req, res) => {
    try {
      const tutorialId = parseInt(req.params.tutorialId);
      if (isNaN(tutorialId)) {
        return res.status(400).send("Invalid tutorial ID");
      }

      // Check if progress already exists
      const [existingProgress] = await db
        .select()
        .from(userTutorialProgress)
        .where(
          and(
            eq(userTutorialProgress.userId, req.user.id),
            eq(userTutorialProgress.tutorialId, tutorialId),
          ),
        )
        .limit(1);

      if (existingProgress) {
        // Update existing progress
        const [updatedProgress] = await db
          .update(userTutorialProgress)
          .set({
            ...req.body,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(userTutorialProgress.userId, req.user.id),
              eq(userTutorialProgress.tutorialId, tutorialId),
            ),
          )
          .returning();
        res.json(updatedProgress);
      } else {
        // Create new progress
        const [progress] = await db
          .insert(userTutorialProgress)
          .values({
            userId: req.user.id,
            tutorialId,
            ...req.body,
            createdAt: new Date(),
          })
          .returning();
        res.json(progress);
      }
    } catch (error) {
      console.error("Error updating tutorial progress:", error);
      res.status(500).send("Failed to update tutorial progress");
    }
  });

  app.get("/api/tutorials/:tutorialId/progress", async (req, res) => {
    try {
      const tutorialId = parseInt(req.params.tutorialId);
      if (isNaN(tutorialId)) {
        return res.status(400).send("Invalid tutorial ID");
      }

      const [progress] = await db
        .select()
        .from(userTutorialProgress)
        .where(
          and(
            eq(userTutorialProgress.userId, req.user.id),
            eq(userTutorialProgress.tutorialId, tutorialId),
          ),
        )
        .limit(1);

      res.json(progress || null);
    } catch (error) {
      console.error("Error fetching tutorial progress:", error);
      res.status(500).send("Failed to fetch tutorial progress");
    }
  });

  // Bass Coins Achievements Routes
  app.get("/api/bass-coins/achievements", async (req, res) => {
    try {
      const allAchievements = await db.query.bassCoinsAchievements.findMany({
        orderBy: (bassCoinsAchievements, { asc }) => [asc(bassCoinsAchievements.title)],
      });
      res.json(allAchievements);
    } catch (error) {
      console.error("Error fetching achievements:", error);
      res.status(500).send("Failed to fetch achievements");
    }
  });

  app.post("/api/users/:userId/achievements", checkPermission("feature", "award-achievement"), async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const achievementId = parseInt(req.body.achievementId);

      if (isNaN(userId) || isNaN(achievementId)) {
        return res.status(400).send("Invalid user or achievement ID");
      }

      const [achievement] = await db
        .insert(userAchievements)
        .values({
          userId,
          achievementId,
          createdAt: new Date(),
        })
        .returning();

      res.json(achievement);
    } catch (error) {
      console.error("Error awarding achievement:", error);
      res.status(500).send("Failed to award achievement");
    }
  });

  app.get("/api/users/:userId/achievements", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (isNaN(userId)) {
        return res.status(400).send("Invalid user ID");
      }

      const userAchievementsList = await db.query.userAchievements.findMany({
        where: eq(userAchievements.userId, userId),
        with: {
          achievement: true,
        },
        orderBy: (userAchievements, { desc }) => [desc(userAchievements.createdAt)],
      });
      res.json(userAchievementsList);
    } catch (error) {
      console.error("Error fetching user achievements:", error);
      res.status(500).send("Failed to fetch user achievements");
    }
  });

  // Bass Coins Leaderboard Routes
  app.get("/api/bass-coins/leaderboard", async (req, res) => {
    try {
      const leaderboard = await db.query.bassCoinsLeaderboard.findMany({
        orderBy: (bassCoinsLeaderboard, { desc }) => [desc(bassCoinsLeaderboard.balance)],
      });
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).send("Failed to fetch leaderboard");
    }
  });

  // Bass Coins Feature Stats Routes
  app.get("/api/bass-coins/feature-stats", async (req, res) => {
    try {
      const featureStats = await db.query.bassCoinsFeatureStats.findMany({
        orderBy: (bassCoinsFeatureStats, { desc }) => [desc(bassCoinsFeatureStats.totalAwarded)],
      });
      res.json(featureStats);
    } catch (error) {
      console.error("Error fetching feature stats:", error);
      res.status(500).send("Failed to fetch feature stats");
    }
  });

  // Site Notifications Routes
  app.get("/api/notifications", async (req, res) => {
    try {
      const notificationsList = await db.query.notifications.findMany({
        where: eq(notifications.userId, req.user.id),
        orderBy: (notifications, { desc }) => [desc(notifications.createdAt)],
      });
      res.json(notificationsList);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).send("Failed to fetch notifications");
    }
  });

  app.put("/api/notifications/:id", async (req, res) => {
    try {
      const notificationId = parseInt(req.params.id);
      if (isNaN(notificationId)) {
        return res.status(400).send("Invalid notification ID");
      }

      const [notification] = await db
        .update(notifications)
        .set({ isRead: true, updatedAt: new Date() })
        .where(
          and(
            eq(notifications.id, notificationId),
            eq(notifications.userId, req.user.id),
          ),
        )
        .returning();

      if (!notification) {
        return res.status(404).send("Notification not found");
      }

      res.json(notification);
    } catch (error) {
      console.error("Error updating notification:", error);
      res.status(500).send("Failed to update notification");
    }
  });

  // Menu Items Routes
  app.get("/api/menu-items", async (_req, res) => {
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

  app.post("/api/admin/menu-items", checkPermission("feature", "manage-menu"), async (req, res) => {
    try {
      const [menuItem] = await db
        .insert(menuItems)
        .values({
          ...req.body,
          createdAt: new Date(),
        })
        .returning();

      res.json(menuItem);
    } catch (error) {
      console.error("Error creating menu item:", error);
      res.status(500).send("Failed to create menu item");
    }
  });

  app.put("/api/admin/menu-items/:id", checkPermission("feature", "manage-menu"), async (req, res) => {
    try {
      const menuItemId = parseInt(req.params.id);
      if (isNaN(menuItemId)) {
        return res.status(400).send("Invalid menu item ID");
      }

      const updateFields = { ...req.body, updatedAt: new Date() };
      delete updateFields.id; // Remove id from update payload

      const [menuItem] = await db
        .update(menuItems)
        .set(updateFields)
        .where(eq(menuItems.id, menuItemId))
        .returning();

      if (!menuItem) {
        return res.status(404).send("Menu item not found");
      }

      res.json(menuItem);
    } catch (error) {
      console.error("Error updating menu item:", error);
      res.status(500).send("Failed to update menu item");
    }
  });

  app.delete("/api/admin/menu-items/:id", checkPermission("feature", "manage-menu"), async (req, res) => {
    try {
      const menuItemId = parseInt(req.params.id);
      if (isNaN(menuItemId)) {
        return res.status(400).send("Invalid menu item ID");
      }

      await db.delete(menuItems).where(eq(menuItems.id, menuItemId));
      res.json({ message: "Menu item deleted successfully" });
    } catch (error) {
      console.error("Error deleting menu item:", error);
      res.status(500).send("Failed to delete menu item");
    }
  });


  // Blogs Routes
  app.get("/api/blogs", async (_req, res) => {
    try {
      const allBlogs = await db.query.blogs.findMany({
        with: {
          category: true,
          user: true,
        },
        orderBy: (blogs, { desc }) => [desc(blogs.createdAt)],
      });
      res.json(allBlogs);
    } catch (error) {
      console.error("Error fetching blogs:", error);
      res.status(500).send("Failed to fetch blogs");
    }
  });

  app.post("/api/admin/blogs", checkPermission("feature", "manage-blogs"), async (req, res) => {
    try {
      const [blog] = await db
        .insert(blogs)
        .values({
          ...req.body,
          userId: req.user.id,
          createdAt: new Date(),
        })
        .returning();

      res.json(blog);
    } catch (error) {
      console.error("Error creating blog:", error);
      res.status(500).send("Failed to create blog");
    }
  });

  app.put("/api/admin/blogs/:id", checkPermission("feature", "manage-blogs"), async (req, res) => {
    try {
      const blogId = parseInt(req.params.id);
      if (isNaN(blogId)) {
        return res.status(400).send("Invalid blog ID");
      }

      const updateFields = { ...req.body, updatedAt: new Date() };
      delete updateFields.id; // Remove id from update payload

      const [blog] = await db
        .update(blogs)
        .set(updateFields)
        .where(eq(blogs.id, blogId))
        .returning();

      if (!blog) {
        return res.status(404).send("Blog not found");
      }

      res.json(blog);
    } catch (error) {
      console.error("Error updating blog:", error);
      res.status(500).send("Failed to update blog");
    }
  });

  app.delete("/api/admin/blogs/:id", checkPermission("feature", "manage-blogs"), async (req, res) => {
    try {
      const blogId = parseInt(req.params.id);
      if (isNaN(blogId)) {
        return res.status(400).send("Invalid blog ID");
      }

      await db.delete(blogs).where(eq(blogs.id, blogId));
      res.json({ message: "Blog deleted successfully" });
    } catch (error) {
      console.error("Error deleting blog:", error);
      res.status(500).send("Failed to delete blog");
    }
  });

  // Blog Categories Routes
  app.get("/api/blog-categories", async (_req, res) => {
    try {
      const allCategories = await db.query.blogCategories.findMany({
        orderBy: (blogCategories, { asc }) => [asc(blogCategories.name)],
      });
      res.json(allCategories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).send("Failed to fetch categories");
    }
  });

  app.post("/api/admin/blog-categories", checkPermission("feature", "manage-blog-categories"), async (req, res) => {
    try {
      const [category] = await db
        .insert(blogCategories)
        .values(req.body)
        .returning();
      res.json(category);
    } catch (error) {
      console.error("Error creating category:", error);
      res.status(500).send("Failed to create category");
    }
  });

  app.put("/api/admin/blog-categories/:id", checkPermission("feature", "manage-blog-categories"), async (req, res) => {
    try {
      const categoryId = parseInt(req.params.id);
      if (isNaN(categoryId)) {
        return res.status(400).send("Invalid category ID");
      }

      const [category] = await db
        .update(blogCategories)
        .set(req.body)
        .where(eq(blogCategories.id, categoryId))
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

  app.delete("/api/admin/blog-categories/:id", checkPermission("feature", "manage-blog-categories"), async (req, res) => {
    try {
      const categoryId = parseInt(req.params.id);
      if (isNaN(categoryId)) {
        return res.status(400).send("Invalid category ID");
      }

      await db.delete(blogCategories).where(eq(blogCategories.id, categoryId));
      res.json({ message: "Category deleted successfully" });
    } catch (error) {
      console.error("Error deleting category:", error);
      res.status(500).send("Failed to delete category");
    }
  });


  // Blog Permissions Routes
  app.get("/api/blog-permissions", async (_req, res) => {
    try {
      const allPermissions = await db.query.blogPermissions.findMany({
        orderBy: (blogPermissions, { asc }) => [asc(blogPermissions.name)],
      });
      res.json(allPermissions);
    } catch (error) {
      console.error("Error fetching permissions:", error);
      res.status(500).send("Failed to fetch permissions");
    }
  });

  app.post("/api/admin/blog-permissions", checkPermission("feature", "manage-blog-permissions"), async (req, res) => {
    try {
      const [permission] = await db
        .insert(blogPermissions)
        .values(req.body)
        .returning();
      res.json(permission);
    } catch (error) {
      console.error("Error creating permission:", error);
      res.status(500).send("Failed to create permission");
    }
  });

  app.put("/api/admin/blog-permissions/:id", checkPermission("feature", "manage-blog-permissions"), async (req, res) => {
    try {
      const permissionId = parseInt(req.params.id);
      if (isNaN(permissionId)) {
        return res.status(400).send("Invalid permission ID");
      }

      const [permission] = await db
        .update(blogPermissions)
        .set(req.body)
        .where(eq(blogPermissions.id, permissionId))
        .returning();

      if (!permission) {
        return res.status(404).send("Permission not found");
      }

      res.json(permission);
    } catch (error) {
      console.error("Error updating permission:", error);
      res.status(500).send("Failed to update permission");
    }
  });

  app.delete("/api/admin/blog-permissions/:id", checkPermission("feature", "manage-blog-permissions"), async (req, res) => {
    try {
      const permissionId = parseInt(req.params.id);
      if (isNaN(permissionId)) {
        return res.status(400).send("Invalid permission ID");
      }

      await db.delete(blogPermissions).where(eq(blogPermissions.id, permissionId));
      res.json({ message: "Permission deleted successfully" });
    } catch (error) {
      console.error("Error deleting permission:", error);
      res.status(500).send("Failed to delete permission");
    }
  });


  // Feature Permissions Routes
  app.get("/api/feature-permissions", async (_req, res) => {
    try {
      const allPermissions = await db.query.featurePermissions.findMany({
        orderBy: (featurePermissions, { asc }) => [asc(featurePermissions.name)],
      });
      res.json(allPermissions);
    } catch (error) {
      console.error("Error fetching permissions:", error);
      res.status(500).send("Failed to fetch permissions");
    }
  });

  app.post("/api/admin/feature-permissions", checkPermission("feature", "manage-feature-permissions"), async (req, res) => {
    try {
      const [permission] = await db
        .insert(featurePermissions)
        .values(req.body)
        .returning();
      res.json(permission);
    } catch (error) {
      console.error("Error creating permission:", error);
      res.status(500).send("Failed to create permission");
    }
  });

  app.put("/api/admin/feature-permissions/:id", checkPermission("feature", "manage-feature-permissions"), async (req, res) => {
    try {
      const permissionId = parseInt(req.params.id);
      if (isNaN(permissionId)) {
        return res.status(400).send("Invalid permission ID");
      }

      const [permission] = await db
        .update(featurePermissions)
        .set(req.body)
        .where(eq(featurePermissions.id, permissionId))
        .returning();

      if (!permission) {
        return res.status(404).send("Permission not found");
      }

      res.json(permission);
    } catch (error) {
      console.error("Error updating permission:", error);
      res.status(500).send("Failed to update permission");
    }
  });

  app.delete("/api/admin/feature-permissions/:id", checkPermission("feature", "manage-feature-permissions"), async (req, res) => {
    try {
      const permissionId = parseInt(req.params.id);
      if (isNaN(permissionId)) {
        return res.status(400).send("Invalid permission ID");
      }

      await db.delete(featurePermissions).where(eq(featurePermissions.id, permissionId));
      res.json({ message: "Permission deleted successfully" });
    } catch (error) {
      console.error("Error deleting permission:", error);
      res.status(500).send("Failed to delete permission");
    }
  });

  // Creek Management Routes
  app.get("/api/admin/creeks", requireAdmin, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const perPage = parseInt(req.query.perPage as string) || 50;
      const search = (req.query.search as string) || "";
      const offset = (page - 1) * perPage;

      const searchCondition = search
        ? or(
            sql`LOWER(${creeks.name}) LIKE ${"%" + search.toLowerCase() + "%"}`,
            sql`${creeks.usgsId} LIKE ${"%" + search + "%"}`,
          )
        : sql`1=1`;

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
        offset: offset,
      });

      res.json({
        creeks: paginatedCreeks,
        total: Number(count),
        currentPage: page,
        totalPages: Math.ceil(Number(count) / perPage),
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
      const usgsResponse = await fetch(
        `https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${usgsId}&parameterCd=00065,00060`,
      );
      const usgsData = await usgsResponse.json();

      const timeSeries = usgsData.value.timeSeries;
      const siteInfo = timeSeries[0]?.sourceInfo;

      if (!siteInfo) {
        return res.status(404).send("USGS site data not found");
      }

      // Extract values
      const gaugeHeight = timeSeries.find(
        (ts) => ts.variable.variableCode[0].value === "00065",
      )?.values[0]?.value[0]?.value;
      const discharge = timeSeries.find(
        (ts) => ts.variable.variableCode[0].value === "00060",
      )?.values[0]?.value[0]?.value;

      // Debug information
      const debugInfo = {
        usgsId,
        siteName: siteInfo.siteName,
        countyCode: siteInfo.siteProperty.find((p) => p.name === "countyCd")
          ?.value,
        timestamp: new Date(),
        gaugeHeight,
        discharge,
        coordinates: {
          latitude: siteInfo.geoLocation.geogLocation.latitude,
          longitude: siteInfo.geoLocation.geogLocation.longitude,
        },
        rawTimeSeries: timeSeries,
      };

      console.log("USGS Debug Data:", JSON.stringify(debugInfo, null, 2));

      const [creek] = await db
        .insert(creeks)
        .values({
          usgsId,
          name: siteInfo.siteName,
          countyCode: siteInfo.siteProperty.find((p) => p.name === "countyCd")
            ?.value,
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
          lastUpdated: new Date(), // Fixed the newDate to new Date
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
          asc(counties.countyName),
        ],
      });
      res.json(allCounties);
    } catch (error) {
      console.error("Error fetching counties:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.delete("/api/admin/permissions/:id", checkPermission("feature", "manage-permissions"), async (req, res) => {
    try {
      const permissionId = parseInt(req.params.id);
      if (isNaN(permissionId)) {
        return res.status(400).send("Invalid permission ID");
      }

      // Delete the permission and any related records
      await db.transaction(async (tx) => {
        // Delete any feature rewards
        await tx
          .delete(bassCoinsFeatureRewards)
          .where(eq(bassCoinsFeatureRewards.featureId, permissionId));

        // Delete the permission
        await tx.delete(permissions).where(eq(permissions.id, permissionId));
      });

      res.json({ message: "Permission deleted successfully" });
    } catch (error) {
      console.error("Error deleting permission:", error);
      res.status(500).send("Failed to delete permission");
    }
  });

  app.get("/api/admin/permissions", requireAdmin, async (req, res) => {
    try {
      const type = req.query.type || "page";
      const perms = await db
        .select()
        .from(permissions)
        .where(eq(permissions.type, type as string));
      res.json(perms);
    } catch (error) {
      console.error("Error fetching permissions:", error);
      res.status(500).send("Failed to fetch permissions");
    }
  });

  async function fetchYouTubeMetadata(videoId: string) {
    try {
      const API_KEY = process.env.YOUTUBE_API_KEY;

      // If no API key is available, let's use a fallback approach
      if (!API_KEY) {
        console.log("No YouTube API key found, using fallback method");
        return fallbackYouTubeMetadata(videoId);
      }

      // Try to fetch using YouTube API
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${API_KEY}`,
      );

      if (!response.ok) {
        console.log(`YouTube API error (status ${response.status}): Using fallback method`);
        return fallbackYouTubeMetadata(videoId);
      }

      const data = await response.json();
      if (!data.items?.[0]) {
        console.log("No video found in YouTube API response, using fallback method");
        return fallbackYouTubeMetadata(videoId);
      }

      const snippet = data.items[0].snippet;
      console.log("Successfully retrieved YouTube metadata using API:", snippet.title);

      return {
        title: snippet.title,
        description: snippet.description,
        thumbnailUrl: snippet.thumbnails.maxres?.url || 
                      snippet.thumbnails.high?.url || 
                      snippet.thumbnails.default?.url || 
                      `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
      };
    } catch (error) {
      console.error("Error in YouTube API metadata fetch:", error);
      return fallbackYouTubeMetadata(videoId);
    }
  }

  // Fallback method when the YouTube API is not available or encounters an issue
  async function fallbackYouTubeMetadata(videoId: string) {
    try {
      console.log("Using fallback method for YouTube metadata for video ID:", videoId);

      // Try to get basic metadata using oEmbed
      const oembedResponse = await fetch(
        `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`
      );

      if (oembedResponse.ok) {
        const oembedData = await oembedResponse.json();
        console.log("Successfully got fallback metadata from oEmbed:", oembedData.title);

        return {
          title: oembedData.title,
          description: '',
          thumbnailUrl: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
        };
      }

      // Last resort: Just return a thumbnail URL
      console.log("Using thumbnail-only fallback for YouTube video:", videoId);
      return {
        title: `YouTube Video ${videoId.substring(0, 8)}...`,
        description: '',
        thumbnailUrl: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
      };
    } catch (error) {
      console.error("Error in YouTube fallback metadata fetch:", error);
      // Final fallback - just return enough to render something
      return {
        title: `YouTube Video`,
        description: '',
        thumbnailUrl: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
      };
    }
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
          received: sites,
        });
      }

      console.log(`Starting import of ${sites.length} creeks:`, sites);

      const results = {
        success: [],
        failed: [],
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
              error: "Creek already exists",
            });
            continue;
          }

          // Fetch site info from USGS
          console.log(`Fetching USGS data for site ${siteId}...`);
          const response = await fetch(
            `https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${siteId}&parameterCd=00065,00060`,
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

          // Extract county code from USGS data
          const countyCd = siteInfo.siteProperty?.find(p => p.name === "countyCd")?.value;
          const stateCd = siteInfo.siteProperty?.find(p => p.name === "stateCd")?.value;

          let countyId = null;

          if (countyCd && stateCd) {
            // Remove leading zeros from county code to match our format
            const formattedCountyCd = countyCd.replace(/^0+/, '');
            const formattedStateCd = stateCd.replace(/^0+/, '');

            // Look up the county in our database
            try {
              // Find the matching county by state code and county code
              const [countyMatch] = await db
                .select()
                .from(counties)
                .where(
                  and(
                    eq(counties.countyCode, formattedCountyCd),
                    like(counties.stateCode, `%${formattedStateCd}%`)
                  )
                )
                .limit(1);

              if (countyMatch) {
                countyId = countyMatch.id;
                console.log(`Matched creek to county: ${countyMatch.countyName}, ${countyMatch.stateName}`);
              } else {
                console.log(`No county match found for code: ${stateCd}-${countyCd}`);
              }
            } catch (error) {
              console.error(`Error looking up county: ${error}`);
            }
          } else {
            console.log(`No county code available for site ${siteId}`);
          }

          // Create creek record
          const [creek] = await db
            .insert(creeks)
            .values({
              usgsId: siteId,
              name: siteInfo.siteName,
              description: `USGS monitoring location ${siteId}`,
              latitude: String(siteInfo.geoLocation.geogLocation.latitude),
              longitude: String(siteInfo.geoLocation.geogLocation.longitude),
              countyId: countyId, // Set the county ID if found
              lastUpdated: new Date(),
              metadata: data,
              active: true,
            })
            .returning();

          console.log(`Successfully imported creek ${siteId}: ${creek.name}`);
          results.success.push({
            siteId,
            creekId: creek.id,
            name: creek.name,
          });
        } catch (error) {
          console.error(`Error importing site ${siteId}:`, error);
          results.failed.push({
            siteId,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }

      console.log("Import complete. Results:", results);
      res.json(results);
    } catch (error) {
      console.error("Bulk import error:", error);
      res.status(500).json({
        error: "Failed to process bulk import",
        details: error instanceof Error ? error.message : String(error),
      });
    }
  });
  app.post("/api/user/bass-coins/award", requireAdmin, async (req, res) => {
    try {
      const { userId, amount, reason } = req.body;

      if (!userId || !amount || !reason) {
        return res.status(400).send("Missing required fields");
      }

      // Check daily limit
      const today = startOfDay(new Date());
      const dailyTotal = await db
        .select({
          total: sql<number>`sum(amount)`,
        })
        .from(bassCoinsTransactions)
        .where(
          and(
            eq(bassCoinsTransactions.userId, userId),
            sql`date(created_at) = ${format(today, "yyyy-MM-dd")}`,
          ),
        );

      const dailyLimit = 1000; // TODO: Make this configurable in admin settings
      if ((dailyTotal[0]?.total || 0) + amount > dailyLimit) {
        return res
          .status(400)
          .send(`Daily limit of ${dailyLimit} Bass Coins would be exceeded`);
      }

      // Record the transaction
      const [transaction] = await db
        .insert(bassCoinsTransactions)
        .values({
          userId,
          amount,
          reason,
          awardedById: req.user.id,
          createdAt: new Date(),
        })
        .returning();

      res.json(transaction);
    } catch (error) {
      console.error("Error awarding Bass Coins:", error);
      res.status(500).send("Failed to award Bass Coins");
    }
  });

  app.get("/api/user/bass-coins/transactions", async (req, res) => {
    if (!req.user?.id || req.user.id === -1) {
      return res.status(401).json({
        error: "Authentication Required",
        message: "Please sign in to view your Bass Coins transactions"
      });
    }

    try {
      const transactions = await db.query.bassCoinsTransactions.findMany({
        where: eq(bassCoinsTransactions.userId, req.user.id),
        orderBy: (bassCoinsTransactions, { desc }) => [
          desc(bassCoinsTransactions.createdAt),
        ],
        with: {
          awardedBy: true,
        },
      });

      res.json(transactions);
    } catch (error) {
      console.error("Error fetching Bass Coins transactions:", error);
      res.status(500).send("Failed to fetch transactions");
    }
  });

  app.get("/api/user/bass-coins", async (req, res) => {
    if (!req.user?.id || req.user.id === -1) {
      return res.status(401).json({
        error: "Authentication Required",
        message: "Please sign in to view your Bass Coins balance"
      });
    }

    try {
      const [result] = await db
        .select({
          balance: sql<number>`coalesce(sum(amount), 0)`,
        })
        .from(bassCoinsTransactions)
        .where(eq(bassCoinsTransactions.userId, req.user.id));

      res.json({ balance: result.balance || 0 });
    } catch (error) {
      console.error("Error fetching Bass Coins balance:", error);
      res.status(500).send("Failed to fetch balance");
    }
  });

  // Add this endpoint after the other Bass Coins related endpoints
  app.put(
    "/api/admin/permissions/:id/reward",
    requireAdmin,
    async (req, res) => {
      try {
        const permissionId = parseInt(req.params.id);
        const { rewardAmount } = req.body;

        if (isNaN(permissionId)) {
          return res.status(400).send("Invalid permission ID");
        }

        // Validate reward amount
        const numericReward = Number(rewardAmount);
        if (isNaN(numericReward) || numericReward < 0) {
          return res
            .status(400)
            .send("Invalid reward amount. Must be a non-negative number.");
        }

        // Format reward amount to 2 decimal places
        const formattedReward = numericReward.toFixed(2);

        // First check if permission exists and is a feature type
        const permission = await db
          .select()
          .from(permissions)
          .where(
            and(
              eq(permissions.id, permissionId),
              eq(permissions.type, "feature"),
            ),
          )
          .limit(1)
          .then((rows) => rows[0]);

        if (!permission) {
          return res.status(404).send("Feature permission not found");
        }

        try {
          // Check if reward exists
          const existingReward = await db
            .select()
            .from(bassCoinsFeatureRewards)
            .where(eq(bassCoinsFeatureRewards.featureId, permissionId))
            .limit(1)
            .then((rows) => rows[0]);

          let updatedReward;
          if (existingReward) {
            // Update existing reward
            [updatedReward] = await db
              .update(bassCoinsFeatureRewards)
              .set({
                rewardAmount: formattedReward,
                updatedAt: new Date(),
              })
              .where(eq(bassCoinsFeatureRewards.featureId, permissionId))
              .returning();
          } else {
            // Create new reward
            [updatedReward] = await db
              .insert(bassCoinsFeatureRewards)
              .values({
                featureId: permissionId,
                rewardAmount: formattedReward,
                isActive: true,
                cooldownMinutes: 0,
              })
              .returning();
          }

          // Get the updated permission with reward
          const [permissionWithReward] = await db
            .select()
            .from(permissions)
            .leftJoin(
              bassCoinsFeatureRewards,
              eq(bassCoinsFeatureRewards.featureId, permissions.id),
            )
            .where(eq(permissions.id, permissionId))
            .limit(1);

          res.json(permissionWithReward);
        } catch (dbError) {
          console.error("Database error while updating reward:", dbError);
          throw new Error("Failed to update reward in database");
        }
      } catch (error: any) {
        console.error("Error updating Bass Coins reward:", error);
        res.status(500).send(error.message || "Failed to update reward");
      }
    },
  );

  // Site Settings Routes
  app.get("/api/admin/site-settings", requireAdmin, async (req, res) => {
    if (!req.user?.isAdmin) {
      return res.status(403).send("Access denied - Admin privileges required");
    }

    try {
      let settings = await db.query.siteSettings.findFirst({
        orderBy: (siteSettings, { desc }) => [desc(siteSettings.id)],
      });

      if (!settings) {
        // Create default settings if none exist
        settings = await db
          .insert(siteSettings)
          .values({
            maintenanceMode: false,
            maintenanceMessage: "Site is under maintenance",
            registrationEnabled: true,
            cacheEnabled: false,
            updatedBy: req.user.id,
          })
          .returning()
          .then((rows) => rows[0]);
      }

      res.json(settings);
    } catch (error) {
      console.error("Error fetching site settings:", error);
      res.status(500).send("Failed to fetch site settings");
    }
  });

  app.put("/api/admin/site-settings", requireAdmin, async (req, res) => {
    if (!req.user?.isAdmin) {
      return res.status(403).send("Access denied - Admin privileges required");
    }

    try {
      let settings = await db.query.siteSettings.findFirst({
        orderBy: (siteSettings, { desc }) => [desc(siteSettings.id)],
      });

      if (!settings) {
        settings = await db
          .insert(siteSettings)
          .values({
            ...req.body,
            updatedBy: req.user.id,
          })
          .returning()
          .then((rows) => rows[0]);
      } else {
        settings = await db
          .update(siteSettings)
          .set({
            ...req.body,
            updatedBy: req.user.id,
            updatedAt: new Date(),
          })
          .where(eq(siteSettings.id, settings.id))
          .returning()
          .then((rows) => rows[0]);
      }

      res.json(settings);
    } catch (error) {
      console.error("Error updating site settings:", error);
      res.status(500).send("Failed to update site settings");
    }
  });

  // Add a permission to follow people (Defunct function we are just testing with)
  app.post(
    "/api/canfollow",
    // Add permission middleware
    checkPermission("feature", "can follow"),
    async (req, res) => {
      try {
        // Your feature logic here
      } catch (error) {
        console.error("Error in your feature:", error);
        res.status(500).send("Failed to process request");
      }
    },
  );

  // Add the statistics endpoint here
  app.get("/api/admin/statistics/current", requireAdmin, async (req, res) => {
    try {
      // Get total users
      const [{ totalUsers }] = await db
        .select({ totalUsers: sql<number>`count(*)` })
        .from(users);

      // Get total casts
      const [{ totalCasts }] = await db
        .select({ totalCasts: sql<number>`count(*)` })
        .from(casts);

      // Get total likes
      const [{ totalLikes }] = await db
        .select({ totalLikes: sql<number>`sum(likes)` })
        .from(casts);

      // Get total comments
      const [{ totalComments }] = await db
        .select({ totalComments: sql<number>`count(*)` })
        .from(comments);

      // Get active users (users who commented or created casts in last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const [{ activeUsers }] = await db
        .select({ activeUsers: sql<number>`count(distinct user_id)` })
        .from(comments)
        .where(sql`created_at > ${sevenDaysAgo}`);

      // Calculate engagement rate
      const engagementRate =
        totalUsers > 0 ? ((activeUsers / totalUsers) * 100).toFixed(2) : 0;

      // Get top categories with cast counts
      const topCategories = await db
        .select({
          name: categories.name,
          count: sql<number>`count(*)`,
        })
        .from(casts)
        .leftJoin(categories, eq(casts.categoryId, categories.id))
        .groupBy(categories.name)
        .limit(5);

      // Get growth statistics
      const [{ sevenDayUsers }] = await db
        .select({ sevenDayUsers: sql<number>`count(*)` })
        .from(users)
        .where(sql`created_at > ${sevenDaysAgo}`);

      const [{ sevenDayCasts }] = await db
        .select({ sevenDayCasts: sql<number>`count(*)` })
        .from(casts)
        .where(sql`created_at > ${sevenDaysAgo}`);

      const fourteenDaysAgo = new Date();
      fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

      const [{ fourteenDayUsers }] = await db
        .select({ fourteenDayUsers: sql<number>`count(*)` })
        .from(users)
        .where(sql`created_at > ${fourteenDaysAgo}`);

      const [{ fourteenDayCasts }] = await db
        .select({ fourteenDayCasts: sql<number>`count(*)` })
        .from(casts)
        .where(sql`created_at > ${fourteenDaysAgo}`);

      const statistics = {
        current: {
          totalUsers,
          totalCasts,
          totalLikes: totalLikes || 0,
          totalComments,
          activeUsers,
          engagementRate: parseFloat(engagementRate as string),
          topCategories: Object.fromEntries(
            topCategories.map((cat) => [
              cat.name || "Uncategorized",
              cat.count,
            ]),
          ),
          sevenDayGrowth: {
            users: sevenDayUsers,
            casts: sevenDayCasts,
          },
          fourteenDayGrowth: {
            users: fourteenDayUsers,
            casts: fourteenDayCasts,
          },
        },
        historical: [], // We'll implement historical data in a future iteration
      };

      res.json(statistics);
    } catch (error) {
      console.error("Error fetching statistics:", error);
      res.status(500).json({ message: "Failed to fetch statistics" });
    }
  });
  // Add site settings routes
  app.get("/api/admin/site-settings", async (req, res) => {
    try {
      const [settings] = await db
        .select()
        .from(siteSettings)
        .orderBy(sql`id desc`)
        .limit(1);

      res.json(settings || { maintenanceMode: false });
    } catch (error) {
      console.error("Error fetching site settings:", error);
      res.status(500).send("Failed to fetch site settings");
    }
  });

  app.put("/api/admin/site-settings", requireAdmin, async (req, res) => {
    try {
      const [settings] = await db
        .insert(siteSettings)
        .values(req.body)
        .returning();

      res.json(settings);
    } catch (error) {
      console.error("Error updating site settings:", error);
      res.status(500).send("Failed to update site settings");
    }
  });

  // Add maintenance mode middleware after auth setup but before routes
  app.use(async (req, res, next) => {
    // Skip maintenance check for all development assets and essential endpoints
    if (
      req.path.startsWith("/@") || // Vite dev server routes
      req.path.startsWith("/node_modules/") ||
      req.path.includes(".hot-update.") ||
      req.path.startsWith("/src/") || // Vite source maps
      req.path.startsWith("/assets/") ||
      req.path === "/api/admin/site-settings" ||
      req.path === "/maintenance" ||
      req.path === "/login" ||
      req.path.endsWith(".js") ||
      req.path.endsWith(".css") ||
      req.path.endsWith(".json") ||
      req.path.endsWith(".ico") ||
      req.path.endsWith(".png") ||
      req.path.endsWith(".svg") ||
      req.path.includes("@vite/client") ||
      req.path.includes("@fs/")
    ) {
      return next();
    }

    try {
      // Allow admins to bypass maintenance mode
      if (req.user?.isAdmin) {
        return next();
      }

      const [settings] = await db
        .select()
        .from(siteSettings)
        .orderBy(sql`id desc`)
        .limit(1);

      if (settings?.maintenanceMode) {
        // Handle API requests
        if (req.path.startsWith("/api/")) {
          return res.status(503).json({
            error: "Site is under maintenance",
            message: settings.maintenanceMessage || "Site is under maintenance",
          });
        }

        // Redirect all other requests to maintenance page
        if (req.path !== "/maintenance") {
          return res.redirect("/maintenance");
        }
      }

      next();
    } catch (error) {
      console.error("Error checking maintenance mode:", error);
      next();
    }
  });

  // Add roadmap routes
  roadmapRoutes(app);

  // Add admin email routes
  adminEmailRoutes(app);

  // Add auth routes
  authRoutes(app);

  // Add email diagnostics routes
  emailDiagnosticsRoutes(app);

  // Add creek routes
  creekRoutes(app);

  // Add weather routes
  weatherRoutes(app);

  // Add featured casts routes
  featuredCastsRoutes(app);

  // Add site notification routes
  siteNotificationRoutes(app);

  // Add awards routes
  app.get("/api/awards", async (_req, res) => {
    try {
      const allAwards = await db.query.awards.findMany({
        orderBy: (awards, { asc }) => [asc(awards.name)],
        with: {
          type: true,
        },
      });
      res.json(allAwards);
    } catch (error) {
      console.error("Error fetching awards:", error);
      res.status(500).send("Failed to fetch awards");
    }
  });

  app.post("/api/admin/awards", checkPermission("feature", "manage-awards"), async (req, res) => {
    try {
      const [award] = await db
        .insert(awards)
        .values({
          ...req.body,
          createdAt: new Date(),
        })
        .returning();
      res.json(award);
    } catch (error) {
      console.error("Error creating award:", error);
      res.status(500).send("Failed to create award");
    }
  });

  app.put("/api/admin/awards/:id", checkPermission("feature", "manage-awards"), async (req, res) => {
    try {
      const awardId = parseInt(req.params.id);
      if (isNaN(awardId)) {
        return res.status(400).send("Invalid award ID");
      }

      const updateFields = { ...req.body, updatedAt: new Date() };
      delete updateFields.id; // Remove id from update payload

      const [award] = await db
        .update(awards)
        .set(updateFields)
        .where(eq(awards.id, awardId))
        .returning();

      if (!award) {
        return res.status(404).send("Award not found");
      }

      res.json(award);
    } catch (error) {
      console.error("Error updating award:", error);
      res.status(500).send("Failed to update award");
    }
  });

  app.delete("/api/admin/awards/:id", checkPermission("feature", "manage-awards"), async (req, res) => {
    try {
      const awardId = parseInt(req.params.id);
      if (isNaN(awardId)) {
        return res.status(400).send("Invalid award ID");
      }

      await db.delete(awards).where(eq(awards.id, awardId));
      res.json({ message: "Award deleted successfully" });
    } catch (error) {
      console.error("Error deleting award:", error);
      res.status(500).send("Failed to delete award");
    }
  });

  // Add award types routes
  app.get("/api/award-types", async (_req, res) => {
    try {
      const allAwardTypes = await db.query.awardTypes.findMany({
        orderBy: (awardTypes, { asc }) => [asc(awardTypes.name)],
      });
      res.json(allAwardTypes);
    } catch (error) {
      console.error("Error fetching award types:", error);
      res.status(500).send("Failed to fetch award types");
    }
  });

  app.post("/api/admin/award-types", checkPermission("feature", "manage-award-types"), async (req, res) => {
    try {
      const [awardType] = await db
        .insert(awardTypes)
        .values(req.body)
        .returning();
      res.json(awardType);
    } catch (error) {
      console.error("Error creating award type:", error);
      res.status(500).send("Failed to create award type");
    }
  });

  app.put("/api/admin/award-types/:id", checkPermission("feature", "manage-award-types"), async (req, res) => {
    try {
      const awardTypeId = parseInt(req.params.id);
      if (isNaN(awardTypeId)) {
        return res.status(400).send("Invalid award type ID");
      }

      const updateFields = { ...req.body, updatedAt: new Date() };
      delete updateFields.id; // Remove id from update payload

      const [awardType] = await db
        .update(awardTypes)
        .set(updateFields)
        .where(eq(awardTypes.id, awardTypeId))
        .returning();

      if (!awardType) {
        return res.status(404).send("Award type not found");
      }

      res.json(awardType);
    } catch (error) {
      console.error("Error updating award type:", error);
      res.status(500).send("Failed to update award type");
    }
  });

  app.delete("/api/admin/award-types/:id", checkPermission("feature", "manage-award-types"), async (req, res) => {
    try {
      const awardTypeId = parseInt(req.params.id);
      if (isNaN(awardTypeId)) {
        return res.status(400).send("Invalid award type ID");
      }

      await db.delete(awardTypes).where(eq(awardTypes.id, awardTypeId));
      res.json({ message: "Award type deleted successfully" });
    } catch (error) {
      console.error("Error deleting award type:", error);
      res.status(500).send("Failed to delete award type");
    }
  });

  // Add comment votes routes
  app.post("/api/comments/:commentId/votes", async (req, res) => {
    try {
      const commentId = parseInt(req.params.commentId);
      if (isNaN(commentId)) {
        return res.status(400).send("Invalid comment ID");
      }

      const { voteType } = req.body;
      if (!voteType || !["up", "down"].includes(voteType)) {
        return res.status(400).send("Invalid vote type");
      }

      // Check if user has already voted
      const existingVote = await db
        .select()
        .from(commentVotes)
        .where(
          and(
            eq(commentVotes.userId, req.user.id),
            eq(commentVotes.commentId, commentId),
          ),
        )
        .limit(1)
        .then((rows) => rows[0]);

      if (existingVote) {
        // Update existing vote
        const [updatedVote] = await db
          .update(commentVotes)
          .set({ voteType })
          .where(eq(commentVotes.id, existingVote.id))
          .returning();
        res.json(updatedVote);
      } else {
        // Create new vote
        const [vote] = await db
          .insert(commentVotes)
          .values({
            userId: req.user.id,
            commentId,
            voteType,
            createdAt: new Date(),
          })
          .returning();
        res.json(vote);
      }
    } catch (error) {
      console.error("Error voting on comment:", error);
      res.status(500).send("Failed to vote on comment");
    }
  });


  // Add this function after the other routes
  function requireAdmin(req, res, next) {
    if (!req.user?.isAdmin) {
      return res.status(403).send("Admin privileges required");
    }
    next();
  }

  // Use the new modular authentication system if the new module is available
  setupAuthentication(app).catch((error) => {
    console.error("Error setting up new authentication module:", error);
    console.log("Falling back to legacy authentication module");
    setupAuth(app);
  });

  // Add this after the other routes
  app.use(async (req, res, next) => {
    try {
      // Get the user from the session
      const user = await getUser(req);
      req.user = user;

      // Continue processing the request
      next();
    } catch (error) {
      console.error("Error fetching user from session:", error);
      res.status(500).send("An error occurred while processing request");
    }
  });

  // Add this function after the other routes
  async function getUser(req) {
    const sessionId = req.session?.id;
    if (!sessionId) return null;

    try {
      // Get user data from the database based on the session ID
      const user = await db.query.users.findFirst({
        where: eq(users.sessionId, sessionId),
      });

      return user;
    } catch (error) {
      console.error("Error fetching user from database:", error);
      return null;
    }
  }

  // Add this after other routes
  app.use((req, res) => {
    console.log("Request received:", req.method, req.url);
    res.status(404).json({ message: "Not Found" });
  });