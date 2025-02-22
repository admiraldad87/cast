import type { Express } from "express";
import { type Server } from "http";
import { createServer, type Server as HTTPServer } from "http";
import { db } from "@db";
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
  tutorials,
  tutorialSteps,
  tutorialProgress,
} from "@db/schema";
import { checkPermission } from "./middleware/check-permission";
import { eq, and, ne, like, sql, or, inArray, asc, desc } from "drizzle-orm";
import { setupAuth } from "./auth";
import multer from "multer";
import { randomBytes } from "crypto";
import path from "path";
import fs from "fs/promises";
import express from "express";
import crypto from "crypto";
import { statistics } from "@db/schema";
import { startOfDay, subDays } from "date-fns";
import { format } from "date-fns";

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

  // User onboarding routes
  app.get("/api/user/onboarding-status", async (req, res) => {
    if (!req.user?.id) {
      return res.json({ completed: false, emailVerified: false });
    }

    try {
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, req.user.id))
        .limit(1);

      if (!user) {
        return res.json({ completed: false, emailVerified: false });
      }

      res.json({
        completed: user.onboarding_completed || false,
        emailVerified: user.emailVerified || false
      });
    } catch (error) {
      console.error("Error fetching onboarding status:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.post("/api/user/complete-onboarding", async (req, res) => {
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
    }

    try {
      // Get user details to verify eligibility
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, req.user.id))
        .limit(1);

      if (!user) {
        return res.status(404).send("User not found");
      }

      if (!user.emailVerified) {
        return res.status(400).send("Email must be verified to complete onboarding");
      }

      if (user.onboarding_completed) {
        return res.status(400).send("Onboarding already completed");
      }

      console.log('Starting onboarding completion transaction for user:', user.id);

      // Start a transaction for atomicity
      const result = await db.transaction(async (tx) => {
        console.log('Inserting Bass Coins transaction for user:', user.id);
        // Award Bass Coins
        await tx
          .insert(bassCoinsTransactions)
          .values({
            userId: req.user.id, // Use req.user.id instead of user.id
            amount: "300.00",
            description: "Welcome bonus - Bass Coins tutorial completed",
            transactionType: "awarded",
            createdAt: new Date(),
          });

        console.log('Updating user onboarding status...');
        // Update user's onboarding status
        const [updatedUser] = await tx
          .update(users)
          .set({
            onboarding_completed: true,
          })
          .where(eq(users.id, user.id))
          .returning();

        return { user: updatedUser };
      });

      console.log('Transaction completed successfully');
      
      res.json({
        message: "Onboarding completed successfully",
        reward: 300,
        user: result.user,
      });
    } catch (error) {
      console.error("Error completing onboarding:", {
        error: error.message,
        stack: error.stack,
        user: req.user.id
      });
      res.status(500).send("Internal server error: " + error.message);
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
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const showAll = req.query.all === "true";
      const showFollowing = req.query.following === "true";

      let collectionsQuery = db.query.collections.findMany({
        where: showAll
          ? undefined
          : showFollowing
            ? undefined
            : eq(collections.userId, req.user.id),
        with: {
          items: {
            with: {
              cast: true,
            },
          },
          user: true,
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
      let filteredCollections = userCollections;
      if (showFollowing) {
        filteredCollections = userCollections.filter((collection) =>
          userFollows.some((follow) => follow.collectionId === collection.id),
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
  app.put("/api/admin/permissions/:id", requireAdmin, async (req, res) => {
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
    checkPermission('feature', 'collection_follow'),
    async (req, res) => {
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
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
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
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
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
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
      if (!req.user?.id) {
        return res.status(401).send("Unauthorized");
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

  app.post("/api/admin/permissions", requireAdmin, async (req, res) => {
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

  app.get("/api/casts", async (req, res) => {
    const sort = (req.query.sort as string) || "random";
    const allCasts = await db.query.casts.findMany({
      with: {
        creator: true,
        category: true,
      },
      orderBy: (casts, { desc }) => [
        sort === "random" ? sql`RANDOM()` : desc(casts.createdAt),
      ],
    });
    res.json(allCasts);
  });

  app.post("/api/casts", async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    try {
      // Check feature permission
      const [permission] = await db
        .select()
        .from(permissions)
        .where(
          and(
            eq(permissions.name, "create_cast"),
            eq(permissions.type, "feature"),
          ),
        )
        .limit(1);

      if (!permission) {
        return res.status(403).send("Feature not configured");
      }

      const hasAccess = req.user.isAdmin
        ? permission.adminAccess
        : permission.userAccess;

      if (!hasAccess) {
        return res.status(403).send("Not authorized to create casts");
      }

      // Check if URL already exists
      const [existingCast] = await db
        .select()
        .from(casts)
        .where(eq(casts.url, req.body.url))
        .limit(1);

      if (existingCast) {
        return res.status(400).send("This video has already been shared");
      }

      // Create the cast
      const [cast] = await db
        .insert(casts)
        .values({
          ...req.body,
          userId: req.user.id,
        })
        .returning();

      // Check and award Bass Coins
      const [reward] = await db
        .select()
        .from(bassCoinsFeatureRewards)
        .where(eq(bassCoinsFeatureRewards.featureId, permission.id))
        .limit(1);

      if (reward && reward.isActive) {
        await db.insert(bassCoinsTransactions).values({
          userId: req.user.id,
          amount: reward.rewardAmount,
          featureId: permission.id,
          description: "Created new cast",
          transactionType: "earned",
          createdAt: new Date(),
        });

        console.log(
          `Awarded ${reward.rewardAmount} bass coins to user ${req.user.id} for creating cast`,
        );
      } else {
        console.log(`No active reward found for permission ${permission.id}`);
      }

      res.json(cast);
    } catch (error: any) {
      if (error.code === "23505" && error.constraint === "casts_url_key") {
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

  // Update the profile endpoint with better error handling
  // Tutorial Management Routes
  app.get("/api/admin/tutorials/:id", requireAdmin, async (req, res) => {
    try {
      const tutorialId = parseInt(req.params.id);
      if (isNaN(tutorialId)) {
        return res.status(400).send("Invalid tutorial ID");
      }

      const [tutorial] = await db.query.tutorials.findMany({
        where: eq(tutorials.id, tutorialId),
        with: {
          steps: {
            orderBy: (steps, { asc }) => [asc(steps.stepNumber)],
          },
        },
        limit: 1,
      });

      if (!tutorial) {
        return res.status(404).send("Tutorial not found");
      }

      res.json(tutorial);
    } catch (error) {
      console.error("Error fetching tutorial:", error);
      res.status(500).send("Internal server error");
    }
  });

  // Update tutorial
  app.put("/api/admin/tutorials/:id", requireAdmin, async (req, res) => {
    try {
      const tutorialId = parseInt(req.params.id);
      if (isNaN(tutorialId)) {
        return res.status(400).send("Invalid tutorial ID");
      }

      const [tutorial] = await db
        .update(tutorials)
        .set({
          ...req.body,
          updatedAt: new Date(),
          updatedBy: req.user?.id,
        })
        .where(eq(tutorials.id, tutorialId))
        .returning();

      if (!tutorial) {
        return res.status(404).send("Tutorial not found");
      }

      res.json(tutorial);
    } catch (error) {
      console.error("Error updating tutorial:", error);
      res.status(500).send("Internal server error");
    }
  });

  // Get tutorial step
  app.get("/api/admin/tutorials/:tutorialId/steps/:stepId", requireAdmin, async (req, res) => {
    try {
      const tutorialId = parseInt(req.params.tutorialId);
      const stepId = parseInt(req.params.stepId);
      
      if (isNaN(tutorialId) || isNaN(stepId)) {
        return res.status(400).send("Invalid tutorial or step ID");
      }

      const [step] = await db.query.tutorialSteps.findMany({
        where: and(
          eq(tutorialSteps.tutorialId, tutorialId),
          eq(tutorialSteps.id, stepId)
        ),
        limit: 1,
      });

      if (!step) {
        return res.status(404).send("Step not found");
      }

      res.json(step);
    } catch (error) {
      console.error("Error fetching tutorial step:", error);
      res.status(500).send("Internal server error");
    }
  });

  // Update tutorial step  
  app.put("/api/admin/tutorials/:tutorialId/steps/:stepId", requireAdmin, async (req, res) => {
    try {
      const tutorialId = parseInt(req.params.tutorialId);
      const stepId = parseInt(req.params.stepId);
      
      if (isNaN(tutorialId) || isNaN(stepId)) {
        return res.status(400).send("Invalid tutorial or step ID");
      }

      const [step] = await db
        .update(tutorialSteps)
        .set({
          ...req.body,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(tutorialSteps.tutorialId, tutorialId),
            eq(tutorialSteps.id, stepId)
          )
        )
        .returning();

      if (!step) {
        return res.status(404).send("Step not found");
      }

      res.json(step);
    } catch (error) {
      console.error("Error updating tutorial step:", error);
      res.status(500).send("Internal server error");
    }
  });

  // Create new tutorial step
  app.post("/api/admin/tutorials/:tutorialId/steps", requireAdmin, async (req, res) => {
    try {
      const tutorialId = parseInt(req.params.tutorialId);
      if (isNaN(tutorialId)) {
        return res.status(400).send("Invalid tutorial ID");
      }

      // Get the current highest step number
      const [lastStep] = await db
        .select({ maxStepNumber: sql<number>`max(step_number)` })
        .from(tutorialSteps)
        .where(eq(tutorialSteps.tutorialId, tutorialId));

      const nextStepNumber = (lastStep?.maxStepNumber || 0) + 1;

      const [step] = await db
        .insert(tutorialSteps)
        .values({
          ...req.body,
          tutorialId,
          stepNumber: nextStepNumber,
        })
        .returning();

      res.json(step);
    } catch (error) {
      console.error("Error creating tutorial step:", error);
      res.status(500).send("Internal server error");
    }
  });

  // Delete tutorial step
  app.delete("/api/admin/tutorials/:tutorialId/steps/:stepId", requireAdmin, async (req, res) => {
    try {
      const tutorialId = parseInt(req.params.tutorialId);
      const stepId = parseInt(req.params.stepId);
      
      if (isNaN(tutorialId) || isNaN(stepId)) {
        return res.status(400).send("Invalid tutorial or step ID");
      }

      await db
        .delete(tutorialSteps)
        .where(
          and(
            eq(tutorialSteps.tutorialId, tutorialId),
            eq(tutorialSteps.id, stepId)
          )
        );

      // Reorder remaining steps
      const remainingSteps = await db
        .select()
        .from(tutorialSteps)
        .where(eq(tutorialSteps.tutorialId, tutorialId))
        .orderBy(tutorialSteps.stepNumber);

      // Update step numbers
      for (let i = 0; i < remainingSteps.length; i++) {
        await db
          .update(tutorialSteps)
          .set({ stepNumber: i + 1 })
          .where(eq(tutorialSteps.id, remainingSteps[i].id));
      }

      res.json({ message: "Step deleted successfully" });
    } catch (error) {
      console.error("Error deleting tutorial step:", error);
      res.status(500).send("Internal server error");
    }
  });

    if (!tutorial) {
      return res.status(404).send("Tutorial not found");
    }

    res.json(tutorial);
  } catch (error) {
    console.error("Error fetching tutorial:", error);
    res.status(500).send("Internal server error");
  }
});

app.get("/api/admin/tutorials/:id/edit", requireAdmin, async (req, res) => {
  try {
    const tutorialId = parseInt(req.params.id);
    if (isNaN(tutorialId)) {
      return res.status(400).send("Invalid tutorial ID");
    }

    const [tutorial] = await db.query.tutorials.findMany({
      where: eq(tutorials.id, tutorialId),
      with: {
        creator: true,
        steps: {
          orderBy: (steps, { asc }) => [asc(steps.stepNumber)],
        },
      },
      limit: 1,
    });

    if (!tutorial) {
      return res.status(404).send("Tutorial not found");
    }

    res.json(tutorial);
  } catch (error) {
    console.error("Error fetching tutorial for edit:", error);
    res.status(500).send("Internal server error");
  }
});

app.get("/api/admin/tutorials", requireAdmin, async (req, res) => {
    try {
      const allTutorials = await db.query.tutorials.findMany({
        orderBy: (tutorials, { desc }) => [desc(tutorials.createdAt)],
        with: {
          steps: true,
        }
      });

      res.json(allTutorials);
    } catch (error) {
      console.error("Error fetching tutorials:", error);
      res.status(500).send("Failed to fetch tutorials");
    }
  });

  // Add tutorial creation endpoint
  app.post("/api/admin/tutorials", requireAdmin, async (req, res) => {
    try {
      const tutorialData = {
        ...req.body,
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: req.user?.id,
        updatedBy: req.user?.id,
      };

      // Start a transaction
      const result = await db.transaction(async (tx) => {
        // Create the tutorial
        const [tutorial] = await tx
          .insert(tutorials)
          .values(tutorialData)
          .returning();

        if (!tutorial) {
          throw new Error("Failed to create tutorial");
        }

        // If steps are provided, create them
        if (req.body.steps && Array.isArray(req.body.steps)) {
          for (const [index, step] of req.body.steps.entries()) {
            await tx.insert(tutorialSteps).values({
              ...step,
              tutorialId: tutorial.id,
              stepNumber: index + 1,
              createdAt: new Date(),
              updatedAt: new Date(),
            });
          }
        }

        return tutorial;
      });

      res.json(result);
    } catch (error) {
      console.error("Error creating tutorial:", error);
      res.status(500).send("Failed to create tutorial");
    }
  });

  // Add default welcome tutorial initialization
  async function initializeWelcomeTutorial() {
    try {
      // Check if welcome tutorial exists 
      const [existingTutorial] = await db
        .select()
        .from(tutorials)
        .where(
          and(
            eq(tutorials.status, "published"),
            eq(tutorials.title, "Welcome to Bass Coins!")
          )
        )
        .limit(1);

      if (existingTutorial) {
        console.log("Welcome tutorial already exists");
        return; // Tutorial already exists
      }

      console.log("Creating welcome tutorial...");

      // Create welcome tutorial
      const [tutorial] = await db
        .insert(tutorials)
        .values({
          title: "Welcome to Bass Coins!",
          description: "Learn how to earn rewards for engaging with our fishing community.",
          icon: "Coins",
          totalReward: "300",
          requiredRole: "user",
          status: "published", 
          autoStart: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          createdBy: 1, // System user
          updatedBy: 1, // System user
        })
        .returning();

      if (!tutorial) {
        throw new Error("Failed to create tutorial");
      }

      // Create tutorial steps with proper types
      const steps = [
        {
          title: "Welcome to Bass Coins!",
          content: "Earn rewards for engaging with our fishing community.",
          stepType: "modal" as const,
          actionTarget: "bassCoinsDisplay",
          stepNumber: 1,
          tutorialId: tutorial.id,
          verificationCriteria: JSON.stringify({
            type: "click",
            element: "bassCoinsDisplay"
          })
        },
        {
          title: "Daily Activities",
          content: "Complete daily activities to earn Bass Coins. Watch your streak grow!",
          stepType: "modal" as const,
          actionTarget: "dailyActivities", 
          stepNumber: 2,
          tutorialId: tutorial.id,
          verificationCriteria: JSON.stringify({
            type: "click",
            element: "dailyActivities"
          })
        },
        {
          title: "Follow Creators",
          content: "Follow your favorite fishing content creators to earn Bass Coins.",
          stepType: "modal" as const,
          actionTarget: "creatorsSection",
          stepNumber: 3,
          tutorialId: tutorial.id,
          verificationCriteria: JSON.stringify({
            type: "click",
            element: "creatorsSection"
          })
        },
        {
          title: "Claim Your Reward",
          content: "You've earned your first Bass Coins! Keep engaging to earn more rewards.",
          stepType: "modal" as const,
          actionTarget: "claimReward",
          stepNumber: 4,
          tutorialId: tutorial.id,
          verificationCriteria: JSON.stringify({
            type: "click",
            element: "claimReward"
          }),
          stepReward: "300"
        }
      ];

      // Insert each step individually to ensure proper typing
      for (const step of steps) {
        await db.insert(tutorialSteps).values(step);
      }

      console.log("Welcome tutorial initialized successfully");
    } catch (error) {
      if (error instanceof Error) {
        console.error("Error initializing welcome tutorial:", error.message);
      } else {
        console.error("Unknown error initializing welcome tutorial");
      }
    }
  }

  // Initialize welcome tutorial when server starts
  initializeWelcomeTutorial().catch(console.error);



  // Add tutorial progress endpoints 
  app.get("/api/tutorials/:id/progress", async (req, res) => {
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const [progress] = await db
        .select()
        .from(tutorialProgress)
        .where(
          and(
            eq(tutorialProgress.tutorialId, parseInt(req.params.id)),
            eq(tutorialProgress.userId, req.user.id)
          )
        )
        .limit(1);

      res.json(progress || { completed: false, currentStep: 0 });
    } catch (error) {
      console.error("Error fetching tutorial progress:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.post("/api/tutorials/:id/complete", async (req, res) => {
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const tutorialId = parseInt(req.params.id);
      
      // Get tutorial details
      const [tutorial] = await db
        .select()
        .from(tutorials)
        .where(eq(tutorials.id, tutorialId))
        .limit(1);

      if (!tutorial) {
        return res.status(404).send("Tutorial not found");
      }

      // Start transaction
      const result = await db.transaction(async (tx) => {
        // Mark tutorial as completed
        await tx
          .insert(tutorialProgress)
          .values({
            tutorialId,
            userId: req.user.id,
            completed: true,
            completedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: [tutorialProgress.tutorialId, tutorialProgress.userId],
            set: { completed: true, completedAt: new Date() },
          });

        // Award Bass Coins if available
        if (tutorial.totalReward > 0) {
          await tx
            .insert(bassCoinsTransactions)
            .values({
              userId: req.user.id,
              amount: tutorial.totalReward.toString(),
              description: `Completed tutorial: ${tutorial.title}`,
              transactionType: "awarded",
              createdAt: new Date(),
            });
        }

        // If this is the onboarding tutorial, mark onboarding as completed
        if (tutorial.isOnboarding) {
          await tx
            .update(users)
            .set({ onboarding_completed: true })
            .where(eq(users.id, req.user.id));
        }

        return { reward: tutorial.totalReward };
      });

      res.json(result);
    } catch (error) {
      console.error("Error completing tutorial:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.post("/api/admin/tutorials", requireAdmin, async (req, res) => {
    try {
      const { title, description, icon, totalReward, requiredRole, status } = req.body;

      const [tutorial] = await db
        .insert(tutorials)
        .values({
          title,
          description,
          icon,
          totalReward: totalReward?.toString(),
          requiredRole,
          status,
          createdBy: req.user!.id,
          updatedBy: req.user!.id,
        })
        .returning();

      res.json(tutorial);
    } catch (error) {
      console.error("Error creating tutorial:", error);
      res.status(500).send("Failed to create tutorial");
    }
  });

  app.put("/api/admin/tutorials/:id", requireAdmin, async (req, res) => {
    try {
      const tutorialId = parseInt(req.params.id);
      if (isNaN(tutorialId)) {
        return res.status(400).send("Invalid tutorial ID");
      }

      const [tutorial] = await db
        .update(tutorials)
        .set({
          ...req.body,
          updatedBy: req.user!.id,
          updatedAt: new Date(),
        })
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

  app.delete("/api/admin/tutorials/:id", requireAdmin, async (req, res) => {
    try {
      const tutorialId = parseInt(req.params.id);
      if (isNaN(tutorialId)) {
        return res.status(400).send("Invalid tutorial ID");
      }

      // Start a transaction to delete tutorial and its steps
      await db.transaction(async (tx) => {
        // Delete tutorial steps first
        await tx
          .delete(tutorialSteps)
          .where(eq(tutorialSteps.tutorialId, tutorialId));

        // Then delete the tutorial
        await tx.delete(tutorials).where(eq(tutorials.id, tutorialId));
      });

      res.json({ message: "Tutorial deleted successfully" });
    } catch (error) {
      console.error("Error deleting tutorial:", error);
      res.status(500).send("Failed to delete tutorial");
    }
  });

  // Tutorial Step Management Routes
  app.post("/api/tutorials/:tutorialId/steps", checkPermission('feature', 'edit_tutorial'), async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const tutorialId = parseInt(req.params.tutorialId);
      if (isNaN(tutorialId)) {
        return res.status(400).send("Invalid tutorial ID");
      }

      // Verify tutorial exists and user has permission
      const [tutorial] = await db
        .select()
        .from(tutorials)
        .where(eq(tutorials.id, tutorialId))
        .limit(1);

      if (!tutorial) {
        return res.status(404).send("Tutorial not found");
      }

      if (!req.user.isAdmin && tutorial.createdBy !== req.user.id) {
        return res.status(403).send("Not authorized to edit this tutorial");
      }

      // Get the current highest step number
      const [lastStep] = await db
        .select()
        .from(tutorialSteps)
        .where(eq(tutorialSteps.tutorialId, tutorialId))
        .orderBy(desc(tutorialSteps.stepNumber))
        .limit(1);

      const nextStepNumber = lastStep ? lastStep.stepNumber + 1 : 1;

      // Create the new step
      const [step] = await db
        .insert(tutorialSteps)
        .values({
          ...req.body,
          tutorialId,
          stepNumber: nextStepNumber,
        })
        .returning();

      // Update the tutorial's total reward if step has a reward
      if (step.stepReward) {
        await db
          .update(tutorials)
          .set({
            totalReward: sql`${tutorials.totalReward} + ${step.stepReward}`,
            updatedAt: new Date(),
            updatedBy: req.user.id,
          })
          .where(eq(tutorials.id, tutorialId));
      }

      res.json(step);
    } catch (error) {
      console.error("Error creating tutorial step:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.put("/api/tutorials/:tutorialId/steps/:stepId", checkPermission('feature', 'edit_tutorial'), async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const tutorialId = parseInt(req.params.tutorialId);
      const stepId = parseInt(req.params.stepId);
      
      if (isNaN(tutorialId) || isNaN(stepId)) {
        return res.status(400).send("Invalid tutorial or step ID");
      }

      // Verify tutorial exists and user has permission
      const [tutorial] = await db
        .select()
        .from(tutorials)
        .where(eq(tutorials.id, tutorialId))
        .limit(1);

      if (!tutorial) {
        return res.status(404).send("Tutorial not found");
      }

      if (!req.user.isAdmin && tutorial.createdBy !== req.user.id) {
        return res.status(403).send("Not authorized to edit this tutorial");
      }

      // Start a transaction to handle reward updates
      const result = await db.transaction(async (tx) => {
        // Get the old step to compare rewards
        const [oldStep] = await tx
          .select()
          .from(tutorialSteps)
          .where(
            and(
              eq(tutorialSteps.id, stepId),
              eq(tutorialSteps.tutorialId, tutorialId)
            )
          )
          .limit(1);

        if (!oldStep) {
          throw new Error("Step not found");
        }

        // Update the step
        const [updatedStep] = await tx
          .update(tutorialSteps)
          .set({
            ...req.body,
            tutorialId, // Ensure tutorialId doesn't change
          })
          .where(
            and(
              eq(tutorialSteps.id, stepId),
              eq(tutorialSteps.tutorialId, tutorialId)
            )
          )
          .returning();

        // Update tutorial total reward if step reward changed
        if (oldStep.stepReward !== updatedStep.stepReward) {
          const rewardDifference = (updatedStep.stepReward || 0) - (oldStep.stepReward || 0);
          if (rewardDifference !== 0) {
            await tx
              .update(tutorials)
              .set({
                totalReward: sql`${tutorials.totalReward} + ${rewardDifference}`,
                updatedAt: new Date(),
                updatedBy: req.user.id,
              })
              .where(eq(tutorials.id, tutorialId));
          }
        }

        return { step: updatedStep };
      });

      res.json(result.step);
    } catch (error) {
      console.error("Error updating tutorial step:", error);
      if (error.message === "Step not found") {
        res.status(404).send(error.message);
      } else {
        res.status(500).send("Internal server error");
      }
    }
  });

  app.delete("/api/tutorials/:tutorialId/steps/:stepId", checkPermission('feature', 'edit_tutorial'), async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const tutorialId = parseInt(req.params.tutorialId);
      const stepId = parseInt(req.params.stepId);
      
      if (isNaN(tutorialId) || isNaN(stepId)) {
        return res.status(400).send("Invalid tutorial or step ID");
      }

      // Verify tutorial exists and user has permission
      const [tutorial] = await db
        .select()
        .from(tutorials)
        .where(eq(tutorials.id, tutorialId))
        .limit(1);

      if (!tutorial) {
        return res.status(404).send("Tutorial not found");
      }

      if (!req.user.isAdmin && tutorial.createdBy !== req.user.id) {
        return res.status(403).send("Not authorized to edit this tutorial");
      }

      // Start a transaction to handle step deletion and reordering
      await db.transaction(async (tx) => {
        // Get the step to be deleted
        const [stepToDelete] = await tx
          .select()
          .from(tutorialSteps)
          .where(
            and(
              eq(tutorialSteps.id, stepId),
              eq(tutorialSteps.tutorialId, tutorialId)
            )
          )
          .limit(1);

        if (!stepToDelete) {
          throw new Error("Step not found");
        }

        // Delete the step
        await tx
          .delete(tutorialSteps)
          .where(
            and(
              eq(tutorialSteps.id, stepId),
              eq(tutorialSteps.tutorialId, tutorialId)
            )
          );

        // Update step numbers for remaining steps
        await tx
          .update(tutorialSteps)
          .set({
            stepNumber: sql`${tutorialSteps.stepNumber} - 1`,
          })
          .where(
            and(
              eq(tutorialSteps.tutorialId, tutorialId),
              gt(tutorialSteps.stepNumber, stepToDelete.stepNumber)
            )
          );

        // Update tutorial total reward if deleted step had a reward
        if (stepToDelete.stepReward) {
          await tx
            .update(tutorials)
            .set({
              totalReward: sql`${tutorials.totalReward} - ${stepToDelete.stepReward}`,
              updatedAt: new Date(),
              updatedBy: req.user.id,
            })
            .where(eq(tutorials.id, tutorialId));
        }
      });

      res.json({ message: "Step deleted successfully" });
    } catch (error) {
      console.error("Error deleting tutorial step:", error);
      if (error.message === "Step not found") {
        res.status(404).send(error.message);
      } else {
        res.status(500).send("Internal server error");
      }
    }
  });

  app.post("/api/tutorials/:tutorialId/steps/reorder", checkPermission('feature', 'edit_tutorial'), async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const tutorialId = parseInt(req.params.tutorialId);
      if (isNaN(tutorialId)) {
        return res.status(400).send("Invalid tutorial ID");
      }

      const { stepOrder } = req.body;
      if (!Array.isArray(stepOrder)) {
        return res.status(400).send("Invalid step order format");
      }

      // Verify tutorial exists and user has permission
      const [tutorial] = await db
        .select()
        .from(tutorials)
        .where(eq(tutorials.id, tutorialId))
        .limit(1);

      if (!tutorial) {
        return res.status(404).send("Tutorial not found");
      }

      if (!req.user.isAdmin && tutorial.createdBy !== req.user.id) {
        return res.status(403).send("Not authorized to edit this tutorial");
      }

      // Update step numbers in a transaction
      await db.transaction(async (tx) => {
        for (let i = 0; i < stepOrder.length; i++) {
          const stepId = stepOrder[i];
          await tx
            .update(tutorialSteps)
            .set({ stepNumber: i + 1 })
            .where(
              and(
                eq(tutorialSteps.id, stepId),
                eq(tutorialSteps.tutorialId, tutorialId)
              )
            );
        }

        // Update tutorial's updatedAt timestamp
        await tx
          .update(tutorials)
          .set({
            updatedAt: new Date(),
            updatedBy: req.user.id,
          })
          .where(eq(tutorials.id, tutorialId));
      });

      res.json({ message: "Steps reordered successfully" });
    } catch (error) {
      console.error("Error reordering tutorial steps:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.get("/api/tutorials", async (req, res) => {
    try {
      const status = req.query.status as string;
      const requiredRole = req.query.requiredRole as string;
      
      let conditions = [];
      if (status) {
        conditions.push(eq(tutorials.status, status));
      }
      if (requiredRole) {
        conditions.push(eq(tutorials.requiredRole, requiredRole));
      }

      const allTutorials = await db
        .select({
          id: tutorials.id,
          title: tutorials.title,
          description: tutorials.description,
          icon: tutorials.icon,
          totalReward: tutorials.totalReward,
          status: tutorials.status,
          requiredRole: tutorials.requiredRole,
          createdBy: tutorials.createdBy,
          updatedBy: tutorials.updatedBy,
          createdAt: tutorials.createdAt,
          updatedAt: tutorials.updatedAt,
        })
        .from(tutorials)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(tutorials.createdAt));

      // Fetch related data
      const tutorialsWithDetails = await Promise.all(
        allTutorials.map(async (tutorial) => {
          const steps = await db
            .select({
              id: tutorialSteps.id,
              stepNumber: tutorialSteps.stepNumber,
              title: tutorialSteps.title,
              content: tutorialSteps.content,
              stepType: tutorialSteps.stepType,
              stepReward: tutorialSteps.stepReward,
              actionTarget: tutorialSteps.actionTarget,
              verificationCriteria: tutorialSteps.verificationCriteria,
            })
            .from(tutorialSteps)
            .where(eq(tutorialSteps.tutorialId, tutorial.id))
            .orderBy(asc(tutorialSteps.stepNumber));

          const [creator] = await db
            .select({
              id: users.id,
              username: users.username,
              avatarUrl: users.avatarUrl,
            })
            .from(users)
            .where(eq(users.id, tutorial.createdBy))
            .limit(1);

          return {
            ...tutorial,
            steps,
            creator: creator || null,
          };
        })
      );

      console.log("Successfully fetched tutorials:", {
        count: tutorialsWithDetails.length,
        firstTutorial: tutorialsWithDetails[0] || null,
      });

      res.json(tutorialsWithDetails);
    } catch (error) {
      console.error("Error fetching tutorials:", {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      });
      res.status(500).json({
        message: "Internal server error",
        details: process.env.NODE_ENV === 'development' 
          ? error instanceof Error ? error.message : 'Unknown error'
          : undefined
      });
    }
  });

  app.post("/api/tutorials", checkPermission('feature', 'create_tutorial'), async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    try {
      // Start a transaction
      const result = await db.transaction(async (tx) => {
        // Create the tutorial
        const [tutorial] = await tx
          .insert(tutorials)
          .values({
            ...req.body,
            createdBy: req.user.id,
            updatedBy: req.user.id,
            status: "draft",
          })
          .returning();

        // Check for Bass Coins reward eligibility
        const [permission] = await tx
          .select()
          .from(permissions)
          .where(eq(permissions.name, "create_tutorial"))
          .limit(1);

        if (permission) {
          const [reward] = await tx
            .select()
            .from(bassCoinsFeatureRewards)
            .where(eq(bassCoinsFeatureRewards.featureId, permission.id))
            .limit(1);

          if (reward && reward.isActive) {
            // Award Bass Coins
            await tx.insert(bassCoinsTransactions).values({
              userId: req.user.id,
              amount: reward.rewardAmount,
              description: "Created new tutorial",
              transactionType: "earned",
              featureId: permission.id,
            });

            // Create notification
            await tx.insert(notifications).values({
              userId: req.user.id,
              type: "bass_coins",
              message: `You earned ${reward.rewardAmount} Bass Coins for creating a tutorial!`,
              metadata: {
                amount: reward.rewardAmount,
                tutorialId: tutorial.id,
                tutorialTitle: tutorial.title,
              },
            });
          }
        }

        return { tutorial };
      });

      res.json(result.tutorial);
    } catch (error) {
      console.error("Error creating tutorial:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.get("/api/tutorials/:id", async (req, res) => {
    try {
      const tutorialId = parseInt(req.params.id);
      if (isNaN(tutorialId)) {
        return res.status(400).send("Invalid tutorial ID");
      }

      const [tutorial] = await db.query.tutorials.findMany({
        where: eq(tutorials.id, tutorialId),
        with: {
          creator: true,
          steps: {
            orderBy: (steps, { asc }) => [asc(steps.stepNumber)],
          },
        },
        limit: 1,
      });

      if (!tutorial) {
        return res.status(404).send("Tutorial not found");
      }

      // If user is logged in, include their progress
      if (req.user) {
        const [progress] = await db
          .select()
          .from(tutorialProgress)
          .where(
            and(
              eq(tutorialProgress.tutorialId, tutorialId),
              eq(tutorialProgress.userId, req.user.id),
            ),
          )
          .limit(1);

        res.json({ ...tutorial, userProgress: progress || null });
      } else {
        res.json(tutorial);
      }
    } catch (error) {
      console.error("Error fetching tutorial:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.put("/api/tutorials/:id", checkPermission('feature', 'edit_tutorial'), async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const tutorialId = parseInt(req.params.id);
      if (isNaN(tutorialId)) {
        return res.status(400).send("Invalid tutorial ID");
      }

      // Verify ownership or admin status
      const [existingTutorial] = await db
        .select()
        .from(tutorials)
        .where(eq(tutorials.id, tutorialId))
        .limit(1);

      if (!existingTutorial) {
        return res.status(404).send("Tutorial not found");
      }

      if (!req.user.isAdmin && existingTutorial.createdBy !== req.user.id) {
        return res.status(403).send("Not authorized to edit this tutorial");
      }

      const result = await db.transaction(async (tx) => {
        // Update the tutorial
        const [tutorial] = await tx
          .update(tutorials)
          .set({
            ...req.body,
            updatedBy: req.user.id,
            updatedAt: new Date(),
          })
          .where(eq(tutorials.id, tutorialId))
          .returning();

        // Award Bass Coins if applicable
        const [permission] = await tx
          .select()
          .from(permissions)
          .where(eq(permissions.name, "edit_tutorial"))
          .limit(1);

        if (permission) {
          const [reward] = await tx
            .select()
            .from(bassCoinsFeatureRewards)
            .where(eq(bassCoinsFeatureRewards.featureId, permission.id))
            .limit(1);

          if (reward && reward.isActive) {
            await tx.insert(bassCoinsTransactions).values({
              userId: req.user.id,
              amount: reward.rewardAmount,
              description: "Updated tutorial",
              transactionType: "earned",
              featureId: permission.id,
            });

            await tx.insert(notifications).values({
              userId: req.user.id,
              type: "bass_coins",
              message: `You earned ${reward.rewardAmount} Bass Coins for updating a tutorial!`,
              metadata: {
                amount: reward.rewardAmount,
                tutorialId: tutorial.id,
                tutorialTitle: tutorial.title,
              },
            });
          }
        }

        return { tutorial };
      });

      res.json(result.tutorial);
    } catch (error) {
      console.error("Error updating tutorial:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.delete("/api/tutorials/:id", checkPermission('feature', 'delete_tutorial'), async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const tutorialId = parseInt(req.params.id);
      if (isNaN(tutorialId)) {
        return res.status(400).send("Invalid tutorial ID");
      }

      // Verify ownership or admin status
      const [tutorial] = await db
        .select()
        .from(tutorials)
        .where(eq(tutorials.id, tutorialId))
        .limit(1);

      if (!tutorial) {
        return res.status(404).send("Tutorial not found");
      }

      if (!req.user.isAdmin && tutorial.createdBy !== req.user.id) {
        return res.status(403).send("Not authorized to delete this tutorial");
      }

      // Delete all related records in a transaction
      await db.transaction(async (tx) => {
        // Delete progress records
        await tx
          .delete(tutorialProgress)
          .where(eq(tutorialProgress.tutorialId, tutorialId));

        // Delete steps
        await tx
          .delete(tutorialSteps)
          .where(eq(tutorialSteps.tutorialId, tutorialId));

        // Delete the tutorial
        await tx
          .delete(tutorials)
          .where(eq(tutorials.id, tutorialId));
      });

      res.json({ message: "Tutorial deleted successfully" });
    } catch (error) {
      console.error("Error deleting tutorial:", error);
      res.status(500).send("Internal server error");
    }
  });

  // Creator profile routes
  app.get("/api/creators/profile", async (req, res) => {
    if (!req.user) {
      console.log("Profile fetch failed: User not authenticated");
      return res.status(401).send("Unauthorized");
    }

    try {
      console.log(`Fetching creator profile for user ID: ${req.user.id}`);
      
      const [creator] = await db
        .select()
        .from(creators)
        .where(eq(creators.owner_id, req.user.id))
        .limit(1);

      if (!creator) {
        console.log(`No creator profile found for user ID: ${req.user.id}`);
        return res.status(404).json({
          message: "Creator profile not found", 
          code: "PROFILE_NOT_FOUND"
        });
      }

      console.log(`Successfully fetched creator profile: ${creator.id}`);
      res.json(creator);
    } catch (error) {
      console.error("Error fetching creator profile:", error);
      res.status(500).json({
        message: "Failed to fetch creator profile",
        code: "PROFILE_FETCH_ERROR" 
      });
    }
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
            acc[cast.creatorId] = { totalCasts: 0, totalLikes: 0, totalShares: 0 };
          }

          acc[cast.creatorId].totalCasts++;
          acc[cast.creatorId].totalLikes += cast.likes || 0;
          acc[cast.creatorId].totalShares += cast.shares || 0;
          return acc;
        },
        {} as Record<number, { totalCasts: number; totalLikes: number; totalShares: number }>,
      );

      res.json(stats);
    } catch (error) {
      console.error("Error fetching creator stats:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.get("/api/creators/following", async (req, res) => {
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const followedCreators = await db
        .select({
          creatorId: creatorFollowers.creatorId,
        })
        .from(creatorFollowers)
        .where(eq(creatorFollowers.followerId, req.user.id));

      res.json(
        followedCreators.map(f => ({
          creatorId: f.creatorId,
          isFollowing: true
        }))
      );
    } catch (error) {
      console.error("Error fetching followed creators:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.get("/api/admin/creators", requireAdmin, async (req, res) => {
    try {
      const search = (req.query.search as string) || "";
      const page = parseInt(req.query.page as string) || 1;
      const perPage = parseInt(req.query.perPage as string) || 10;
      const sortField = (req.query.sortField as string) || "creator_channel_name";
      const sortOrder = (req.query.sortOrder as string) || "asc";
      const offset = (page - 1) * perPage;

      console.log("Debug - Admin creators request params:", { search, page, perPage, sortField, sortOrder });

      // Get total count for pagination
      const [{ count }] = await db
        .select({ count: sql<number>`count(*)` })
        .from(creators)
        .where(
          search ? like(creators.creator_channel_name, `%${search}%`) : undefined,
        );

      // Query creators with their owners
      const creatorsList = await db.query.creators.findMany({
        limit: perPage,
        offset,
        with: {
          owner: true,
        },
        where: search
          ? like(creators.creator_channel_name, `%${search}%`)
          : undefined,
        orderBy: sortOrder === "asc"
          ? [asc(creators[sortField as keyof typeof creators])]
          : [desc(creators[sortField as keyof typeof creators])],
      });

      // Log the raw creator data
      console.log("Debug - Raw creators data:", creatorsList.map(c => ({
        id: c.id,
        name: c.creator_channel_name,
        owner_id: c.owner_id,
        owner: c.owner ? { id: c.owner.id, username: c.owner.username } : null
      })));

      // Transform the data
      const transformedCreators = creatorsList.map(creator => ({
        ...creator,
        owner: creator.owner ? {
          id: creator.owner.id,
          username: creator.owner.username
        } : null
      }));

      const response = {
        creators: transformedCreators,
        total: Number(count),
        page,
        perPage
      };

      console.log("Debug - Final response:", response);
      res.json(response);

    } catch (error) {
      console.error("Error fetching creators:", error);
      res.status(500).json({
        error: "Failed to fetch creators",
        details: error instanceof Error ? error.message : String(error)
      });
    }
  });

  app.post("/api/creators/:creatorId/follow", async (req, res) => {
    if (!req.user?.id) {
      console.log("Follow attempt failed: User not authenticated");
      return res.status(401).send("Unauthorized");
    }

    try {
      const creatorId = parseInt(req.params.creatorId);
      if (isNaN(creatorId)) {
        console.log("Follow attempt failed: Invalid creator ID");
        return res.status(400).send("Invalid creator ID");
      }

      // Check if creator exists
      const [creator] = await db
        .select()
        .from(creators)
        .where(eq(creators.id, creatorId))
        .limit(1);

      if (!creator) {
        console.log(`Follow attempt failed: Creator ${creatorId} not found`);
        return res.status(404).send("Creator not found");
      }

      // Check if already following
      const [existingFollow] = await db
        .select()
        .from(creatorFollowers)
        .where(
          and(
            eq(creatorFollowers.creatorId, creatorId),
            eq(creatorFollowers.followerId, req.user.id)
          )
        )
        .limit(1);

      if (existingFollow) {
        console.log(`User ${req.user.id} is already following creator ${creatorId}`);
        return res.status(400).json({
          error: "Already following this creator",
          isFollowing: true
        });
      }

      // Start a transaction to update both tables
      await db.transaction(async (tx) => {
        // Create follow relationship
        await tx
          .insert(creatorFollowers)
          .values({
            creatorId,
            followerId: req.user.id,
            createdAt: new Date(),
          });

        // Create notification for creator
        if (creator.owner_id && creator.owner_id !== req.user.id) {
          await tx
            .insert(notifications)
            .values({
              userId: creator.owner_id,
              type: "creator_follow",
              message: `${req.user.username} started following you`,
              metadata: {
                followerId: req.user.id,
                followerUsername: req.user.username,
                followerAvatarUrl: req.user.avatarUrl
              },
              createdAt: new Date()
            });
        }
      });

      console.log(`User ${req.user.id} successfully followed creator ${creatorId}`);
      res.json({
        success: true,
        message: "Successfully followed creator",
        isFollowing: true
      });
    } catch (error) {
      console.error("Error in follow creator:", error);
      res.status(500).send("Failed to follow creator");
    }
  });

  app.get("/api/creators", async (req, res) => {
    try {
      const allCreators = await db.query.creators.findMany({
        with: {
          casts: {
            orderBy: (casts, { desc }) => [desc(casts.createdAt)],
            limit: 2,
          },
          followerRelations: {
            with: {
              follower: {
                columns: {
                  id: true,
                  username: true,
                  avatarUrl: true,
                }
              }
            }
          }
        },
        orderBy: (creators, { desc }) => [desc(creators.createdAt)],
      });

      const transformedCreators = allCreators.map(creator => ({
        ...creator,
        followers: creator.followerRelations?.length || 0,
        followersList: creator.followerRelations?.map(f => ({
          id: f.follower.id,
          username: f.follower.username,
          avatarUrl: f.follower.avatarUrl,
          followedAt: f.createdAt
        })) || [],
        casts: creator.casts,
      }));

      res.json(transformedCreators);
    } catch (error) {
      console.error("Error fetching creators:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.get("/api/creators/top", async (_req, res) => {
    const topCreators = await db.query.creators.findMany({
      where: (creators, { ne }) => ne(creators.creator_channel_name, "admin"), // Exclude admin user
      with: {
        casts: {
          orderBy: (casts, { desc }) => [desc(casts.createdAt)],
          limit: 1,
        },
      },
      orderBy: (creators, { desc }) => [desc(creators.createdAt)],
      limit: 5,
    });

    // Transform the response to include latestCast
    const transformedCreators = topCreators.map((creator) => ({
      ...creator,
      latestCast: creator.casts[0] || null,
      casts: undefined, // Remove the casts array from the response
    }));

    res.json(transformedCreators);
  });



  app.delete("/api/creators/:creatorId/unfollow", async (req, res) => {
    if (!req.user?.id) {
      console.log("Unfollow attempt failed: User not authenticated");
      return res.status(401).send("Unauthorized");
    }

    try {
      const creatorId = parseInt(req.params.creatorId);
      if (isNaN(creatorId)) {
        console.log("Unfollow attempt failed: Invalid creator ID");
        return res.status(400).send("Invalid creator ID");
      }

      // Check if creator exists and get current follower count
      const [creator] = await db
        .select()
        .from(creators)
        .where(eq(creators.id, creatorId))
        .limit(1);

      if (!creator) {
        console.log(`Unfollow attempt failed: Creator ${creatorId} not found`);
        return res.status(404).send("Creator not found");
      }

      // Start a transaction to update both tables
      await db.transaction(async (tx) => {
        // Remove follow relationship
        const result = await tx
          .delete(creatorFollowers)
          .where(
            and(
              eq(creatorFollowers.creatorId, creatorId),
              eq(creatorFollowers.followerId, req.user.id)
            )
          );

        // Only update follower count if a relationship was actually deleted
        if (result.rowCount > 0) {
          await tx
            .update(creators)
            .set({ followers: Math.max(0, (creator.followers || 0) - 1) })
            .where(eq(creators.id, creatorId));
        }
      });

      console.log(`User ${req.user.id} successfully unfollowed creator ${creatorId}`);
      res.json({ success: true, message: "Successfully unfollowed creator" });
    } catch (error) {
      console.error("Error in unfollow creator:", error);
      res.status(500).send("Failed to unfollow creator");
    }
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

  // Notification routes
  app.get("/api/notifications", async (req, res) => {
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const userNotifications = await db.query.notifications.findMany({
        where: eq(notifications.userId, req.user.id),
        orderBy: (notifications, { desc }) => [desc(notifications.createdAt)],
        limit: 50, // Limit to most recent 50 notifications
      });

      res.json(userNotifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.delete("/api/notifications/:id", async (req, res) => {
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const notificationId = parseInt(req.params.id);
      if (isNaN(notificationId)) {
        return res.status(400).send("Invalid notification ID");
      }

      await db
        .delete(notifications)
        .where(
          and(
            eq(notifications.id, notificationId),
            eq(notifications.userId, req.user.id),
          ),
        );

      res.json({ message: "Notification deleted successfully" });
    } catch (error) {
      console.error("Error deleting notification:", error);
      res.status(500).send("Internal server error");
    }
  });

  // Add helper function for checking Bass Coins milestones
  async function checkBassCoinsMinestones(userId: number) {
    try {
      // Get user's current balance
      const [balanceResult] = await db.execute<{ sum: string }>(sql`
        SELECT COALESCE(SUM(CASE 
          WHEN transaction_type = 'awarded' OR transaction_type = 'earned' THEN amount::numeric
          WHEN transaction_type = 'spent' THEN -amount::numeric
          ELSE 0
        END), 0) as sum
        FROM bass_coins_transactions
        WHERE user_id = ${userId}
      `);

      const currentBalance = parseFloat(balanceResult.sum);
      const milestone = Math.floor(currentBalance / 1000) * 1000;

      if (milestone > 0 && currentBalance >= milestone) {
        // Check if we've already notified for this milestone
        const [existingNotification] = await db
          .select()
          .from(notifications)
          .where(
            and(
              eq(notifications.userId, userId),
              eq(notifications.type, "bass_coins"),
              sql`notifications.metadata->>'milestone' = ${milestone.toString()}`,
            ),
          )
          .limit(1);

        if (!existingNotification) {
          // Create milestone notification
          await db.insert(notifications).values({
            userId,
            type: "bass_coins",
            message: `Congratulations! You've reached ${milestone} Bass Coins! 🎉`,
            metadata: {
              milestone,
              balance: currentBalance,
            },
          });
        }
      }
    } catch (error) {
      console.error("Error checking Bass Coins milestones:", error);
    }
  }

  app.post("/api/notifications/read", async (req, res) => {
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const { notificationIds } = req.body;

      if (!Array.isArray(notificationIds)) {
        return res.status(400).send("Invalid notification IDs");
      }

      await db
        .update(notifications)
        .set({ isRead: true })
        .where(
          and(
            eq(notifications.userId, req.user.id),
            inArray(notifications.id, notificationIds),
          ),
        );

      res.json({ message: "Notifications marked as read" });
    } catch (error) {
      console.error("Error marking notifications as read:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.delete("/api/notifications/:id", async (req, res) => {
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const notificationId = parseInt(req.params.id);
      if (isNaN(notificationId)) {
        return res.status(400).send("Invalid notification ID");
      }

      await db
        .delete(notifications)
        .where(
          and(
            eq(notifications.id, notificationId),
            eq(notifications.userId, req.user.id),
          ),
        );

      res.json({ message: "Notification deleted successfully" });
    } catch (error) {
      console.error("Error deleting notification:", error);
      res.status(500).send("Internal server error");
    }
  });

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
        with: {
          casts: {
            orderBy: (casts, { desc }) => [desc(casts.createdAt)],
            limit: 2,
          }
        },
        limit: 1,
      });

      // Return empty profile info if no creator profile exists
      if (!creator) {
        return res.json({
          owner_id: req.user.id,
          creator_channel_name: req.user.username,
          creator_channel_description: "",
          avatarUrl: req.user.avatarUrl || null,
          casts: [],
          followers: 0,
          exists: false
        });
      }

      res.json({
        ...creator, 
        exists: true
      });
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

      if (uploadType === "creator") {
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

  // Bass Coins feature routes
  // Get balance endpoint
  app.get("/api/user/bass-coins", async (req, res) => {
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const result = await db.execute(sql`
        SELECT COALESCE(SUM(CASE 
          WHEN transaction_type = 'awarded' OR transaction_type = 'earned' THEN amount::numeric
          WHEN transaction_type = 'spent' THEN -amount::numeric
          ELSE 0
        END), 0) as sum
        FROM bass_coins_transactions
        WHERE user_id = ${req.user.id}
      `);

      const balance = result.rows[0]?.sum ?? "0";
      res.json({ balance });
    } catch (error) {
      console.error("Error fetching Bass Coins balance:", error);
      res.status(500).send("Internal server error");
    }
  });

  // Create transaction endpoint
  app.post("/api/bass-coins/transactions", async (req, res) => {
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const [transaction] = await db
        .insert(bassCoinsTransactions)
        .values({
          ...req.body,
          userId: req.user.id,
        })
        .returning();

      // Check for milestones after transaction
      await checkBassCoinsMinestones(req.user.id);

      res.json(transaction);
    } catch (error) {
      console.error("Error creating Bass Coins transaction:", error);
      res.status(500).send("Internal server error");
    }
  });

  // Helper function for checking Bass Coins milestones
  async function checkBassCoinsMinestones(userId: number) {
    try {
      // Get user's current balance
      const [balanceResult] = await db.execute<{ sum: string }>(sql`
        SELECT COALESCE(SUM(CASE 
          WHEN transaction_type = 'awarded' OR transaction_type = 'earned' THEN amount::numeric
          WHEN transaction_type = 'spent' THEN -amount::numeric
          ELSE 0
        END), 0) as sum
        FROM bass_coins_transactions
        WHERE user_id = ${userId}
      `);

      const currentBalance = parseFloat(balanceResult.sum);
      const milestone = Math.floor(currentBalance / 1000) * 1000;

      if (milestone > 0 && currentBalance >= milestone) {
        // Check if we've already notified for this milestone
        const [existingNotification] = await db
          .select()
          .from(notifications)
          .where(
            and(
              eq(notifications.userId, userId),
              eq(notifications.type, "bass_coins"),
              sql`notifications.metadata->>'milestone' = ${milestone.toString()}`,
            ),
          )
          .limit(1);

        if (!existingNotification) {
          // Create milestone notification
          await db.insert(notifications).values({
            userId,
            type: "bass_coins",
            message: `Congratulations! You've reached ${milestone} Bass Coins! 🎉`,
            metadata: {
              milestone,
              balance: currentBalance,
            },
          });
        }
      }
    } catch (error) {
      console.error("Error checking Bass Coins milestones:", error);
    }
  }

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

  app.get("/api/verify-status", async (req, res) => {
  try {
    const { username } = req.query;
    if (!username) {
      return res.status(400).json({ 
        verified: false,
        message: "Username is required"
      });
    }

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.username, username as string))
      .limit(1);

    if (!user) {
      return res.status(404).json({
        verified: false,
        message: "User not found"
      });
    }

    return res.json({
      verified: user.emailVerified,
      message: user.emailVerified ? 
        "Email verified" : 
        "Please verify your email before logging in"
    });
  } catch (error) {
    console.error("Error checking verification status:", error);
    res.status(500).json({
      verified: false,
      message: "Error checking verification status"
    });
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
          sort === "random"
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
        // Continuewith deletion even if this fails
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
        failed: [],
      };

      // Handle nested array structure and ensure we get a flat array of video IDs
      if (!Array.isArray(videos)) {
        throw new Error("Videos must be an array");
      }

      const videoIds = Array.isArray(videos[0]) ? videos[0] : videos;

      if (
        !Array.isArray(videoIds) ||
        !videoIds.every((id) => typeof id === "string")
      ) {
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
            error:
              error instanceof Error ? error.message : "Unknown error occurred",
          });
        }
      }

      res.json(results);
    } catch (error) {
      console.error("Error in bulk import:", error);
      res.status(500).json({
        error: "Failed to process bulk import",
        details:
          error instanceof Error ? error.message : "Unknown error occurred",
      });
    }
  });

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

  app.put("/api/admin/creators/:id/edit", requireAdmin, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      if (isNaN(creatorId)) {
        return res.status(400).send("Invalid creator ID");
      }

      // Validate creator_type if provided
      if (
        req.body.creator_type &&
        !["bass", "cat", "pan", "mixed"].includes(req.body.creator_type)
      ) {
        return res.status(400).send("Invalid creator type");
      }

      const [updatedCreator] = await db
        .update(creators)
        .set({
          ...req.body,
          creator_type: req.body.creator_type || "mixed", // Ensure default if not provided
        })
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
  // Add owner information to the query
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

  // Add this endpoint after the other creator management endpoints
  // Transfer creator ownership
  app.put(
    "/api/admin/creators/:id/transfer-ownership",
    requireAdmin,
    async (req, res) => {
      try {
        const creatorId = parseInt(req.params.id);
        const newOwnerId = req.body.newOwnerId
          ? parseInt(req.body.newOwnerId)
          : null;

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
            createdAt: new Date(),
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
    },
  );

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
        menuType: req.body.menuType || "admin",
        permissionLevel: req.body.permissionLevel || "admin",
        order: req.body.order || 0,
        active: req.body.active !== undefined ? req.body.active : true,
        parentId: req.body.parentId || null,
      };

      // Ensure unique label for the menu type
      const existingItem = await db.query.menuItems.findFirst({
        where: (items, { and, eq }) =>
          and(
            eq(items.label, menuData.label),
            eq(items.menuType, menuData.menuType),
          ),
      });

      if (existingItem) {
        return res.status(400).json({
          error: "Menu item with this label already exists in this menu",
        });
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
      // Handle order-only updates
      if (req.body.order !== undefined && Object.keys(req.body).length === 1) {
        const [updatedMenuItem] = await db
          .update(menuItems)
          .set({ order: req.body.order })
          .where(eq(menuItems.id, menuItemId))
          .returning();

        return res.json(updatedMenuItem);
      }

      // Handle full menu item updates
      const menuData = {
        label: req.body.label,
        url: req.body.url,
        icon: req.body.icon || null,
        menuType: req.body.menuType,
        permissionLevel: req.body.permissionLevel || "admin",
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

  // Update the menu reorder endpoint
  app.put("/api/admin/menu/reorder", requireAdmin, async (req, res) => {
    try {
      const { items } = req.body;

      if (!Array.isArray(items)) {
        return res.status(400).send("Items must be an array");
      }

      // Validate items array
      for (const item of items) {
        if (!Number.isInteger(item.id) || !Number.isInteger(item.order)) {
          return res
            .status(400)
            .send("Each item must have a valid id and order number");
        }

        // Verify the menu item exists
        const [exists] = await db
          .select()
          .from(menuItems)
          .where(eq(menuItems.id, item.id))
          .limit(1);

        if (!exists) {
          return res.status(400).send(`Menu item with id ${item.id} not found`);
        }
      }

      // Perform updates in a transaction
      await db.transaction(async (tx) => {
        for (const item of items) {
          await tx
            .update(menuItems)
            .set({ order: item.order })
            .where(eq(menuItems.id, item.id));
        }
      });

      // Return updated items
      const updatedItems = await db.query.menuItems.findMany({
        where: (menuItems, { inArray }) =>
          inArray(
            menuItems.id,
            items.map((i) => i.id),
          ),
        orderBy: (menuItems, { asc }) => [asc(menuItems.order)],
      });

      res.json(updatedItems);
    } catch (error) {
      console.error("Error reordering menu items:", error);
      res.status(500).send("Failed to reorder menu items");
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
      const menuType = (req.query.type as string) || "main";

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

  // Blog Category Routes
  app.get("/api/admin/blog-categories", requireAdmin, async (_req, res) => {
    try {
      const allCategories = await db.query.blogCategories.findMany({
        orderBy: (categories, { asc }) => [asc(categories.name)],
      });
      res.json(allCategories);
    } catch (error) {
      console.error("Error fetching blog categories:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.post("/api/admin/blog-categories", requireAdmin, async (req, res) => {
    try {
      const [category] = await db
        .insert(blogCategories)
        .values(req.body)
        .returning();
      res.json(category);
    } catch (error) {
      console.error("Error creating blog category:", error);
      res.status(500).send("Failed to create blog category");
    }
  });

  app.put("/api/admin/blog-categories/:id", requireAdmin, async (req, res) => {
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
      console.error("Error updating blog category:", error);
      res.status(500).send("Failed to update blog category");
    }
  });

  // Blog Management Routes
  app.get("/api/admin/blogs", requireAdmin, async (req, res) => {
    try {
      const search = (req.query.search as string) || "";
      const status = (req.query.status as string) || undefined;
      const categoryId = req.query.categoryId
        ? parseInt(req.query.categoryId as string)
        : undefined;
      const page = parseInt(req.query.page as string) || 1;
      const perPage = parseInt(req.query.perPage as string) || 10;
      const offset = (page - 1) * perPage;

      let whereConditions = [];
      if (search) {
        whereConditions.push(
          or(
            like(blogs.title, `%${search}%`),
            like(blogs.content, `%${search}%`),
          ),
        );
      }
      if (status) {
        whereConditions.push(eq(blogs.status, status));
      }
      if (categoryId) {
        whereConditions.push(eq(blogs.categoryId, categoryId));
      }

      const whereClause =
        whereConditions.length > 0 ? and(...whereConditions) : undefined;

      const allBlogs = await db.query.blogs.findMany({
        where: whereClause,
        with: {
          category: true,
          author: true,
        },
        limit: perPage,
        offset,
        orderBy: (blogs, { desc }) => [desc(blogs.createdAt)],
      });

      // Get total count for pagination
      const [{ count }] = await db
        .select({ count: sql<number>`count(*)` })
        .from(blogs)
        .where(whereClause);

      res.json({
        blogs: allBlogs,
        total: Number(count),
      });
    } catch (error) {
      console.error("Error fetching blogs:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.post("/api/admin/blogs", requireAdmin, async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    try {
      // Create the blog post
      const [blog] = await db
        .insert(blogs)
        .values({
          ...req.body,
          authorId: req.user.id,
        })
        .returning();

      // Create default permissions for the blog
      await db.insert(blogPermissions).values({
        blogId: blog.id,
        adminAccess: true,
        creatorAccess: false,
        userAccess: false,
        guestAccess: false,
      });

      res.json(blog);
    } catch (error) {
      console.error("Error creating blog:", error);
      res.status(500).send("Failed to create blog");
    }
  });

  app.put("/api/admin/blogs/:id", requireAdmin, async (req, res) => {
    try {
      const blogId = parseInt(req.params.id);
      if (isNaN(blogId)) {
        return res.status(400).send("Invalid blog ID");
      }

      const [blog] = await db
        .update(blogs)
        .set(req.body)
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

  // Blog Permissions Routes
  app.get(
    "/api/admin/blog-permissions/:blogId",
    requireAdmin,
    async (req, res) => {
      try {
        const blogId = parseInt(req.params.blogId);
        if (isNaN(blogId)) {
          return res.status(400).send("Invalid blog ID");
        }

        const [permissions] = await db
          .select()
          .from(blogPermissions)
          .where(eq(blogPermissions.blogId, blogId))
          .limit(1);

        if (!permissions) {
          return res.status(404).send("Blog permissions not found");
        }

        res.json(permissions);
      } catch (error) {
        console.error("Error fetching blog permissions:", error);
        res.status(500).send("Internal server error");
      }
    },
  );

  app.put(
    "/api/admin/blog-permissions/:blogId",
    requireAdmin,
    async (req, res) => {
      try {
        const blogId = parseInt(req.params.blogId);
        if (isNaN(blogId)) {
          return res.status(400).send("Invalid blog ID");
        }

        const [permissions] = await db
          .update(blogPermissions)
          .set(req.body)
          .where(eq(blogPermissions.blogId, blogId))
          .returning();

        if (!permissions) {
          return res.status(404).send("Blog permissions not found");
        }

        res.json(permissions);
      } catch (error) {
        console.error("Error updating blog permissions:", error);
        res.status(500).send("Failed to update blog permissions");
      }
    },
  );

  // Feature Permissions Routes
  app.get("/api/admin/feature-permissions", requireAdmin, async (_req, res) => {
    try {
      const allPermissions = await db
        .select()
        .from(featurePermissions)
        .orderBy(featurePermissions.featureName);

      res.json(allPermissions);
    } catch (error) {
      console.error("Error fetching feature permissions:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.post("/api/admin/feature-permissions", requireAdmin, async (req, res) => {
    try {
      const [permission] = await db
        .insert(featurePermissions)
        .values(req.body)
        .returning();

      res.json(permission);
    } catch (error) {
      console.error("Error creating feature permission:", error);
      res.status(500).send("Failed to create feature permission");
    }
  });

  app.put(
    "/api/admin/feature-permissions/:id",
    requireAdmin,
    async (req, res) => {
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
        console.error("Error updating feature permission:", error);
        res.status(500).send("Failed to update feature permission");
      }
    },
  );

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

  app.delete("/api/admin/permissions/:id", requireAdmin, async (req, res) => {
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

          // Create creek record
          const [creek] = await db
            .insert(creeks)
            .values({
              usgsId: siteId,
              name: siteInfo.siteName,
              description: `USGS monitoring location ${siteId}`,
              latitude: String(siteInfo.geoLocation.geogLocation.latitude),
              longitude: String(siteInfo.geoLocation.geogLocation.longitude),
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
    if (!req.user) {
      return res.status(401).send("Unauthorized");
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
    if (!req.user) {
      return res.status(401).send("Unauthorized");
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
    checkPermission("feature", "can_follow"),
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

  // Bass Coins Management Routes
  app.get("/api/bass-coins/leaderboard", async (req, res) => {
    try {
      const leaderboard = await db.query.bassCoinsLeaderboard.findMany({
        with: {
          user: true,
        },
        orderBy: (board, { desc }) => [
          desc(board.totalEarned),
          desc(board.streak),
        ],
        limit: 100,
      });

      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.get("/api/bass-coins/achievements", async (req, res) => {
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
    }

    try {
      // Get all achievements
      const achievements = await db.query.bassCoinsAchievements.findMany({
        where: eq(bassCoinsAchievements.isActive, true),
      });

      // Get user's earned achievements
      const userAchievements = await db.query.userAchievements.findMany({
        where: eq(userAchievements.userId, req.user.id),
        with: {
          achievement: true,
        },
      });

      // Combine and format response
      const formattedAchievements = achievements.map((achievement) => ({
        ...achievement,
        earned: userAchievements.some(
          (ua) => ua.achievementId === achievement.id,
        ),
        earnedAt: userAchievements.find(
          (ua) => ua.achievementId === achievement.id,
        )?.earnedAt,
      }));

      res.json(formattedAchievements);
    } catch (error) {
      console.error("Error fetching achievements:", error);
      res.status(500).send("Internal server error");
    }
  });

  app.get("/api/bass-coins/feature-stats", async (req, res) => {
    try {
      const stats = await db.query.bassCoinsFeatureStats.findMany({
        with: {
          feature: true,
        },
        orderBy: (stats, { desc }) => [
          desc(stats.totalAwarded),
          desc(stats.timesUsed),
        ],
      });

      res.json(stats);
    } catch (error) {
      console.error("Error fetching feature stats:", error);
      res.status(500).send("Internal server error");
    }
  });

  // Update existing feature reward endpoint to track stats
  app.post("/api/bass-coins/rewards", requireAdmin, async (req, res) => {
    try {
      const reward = await db.transaction(async (tx) => {
        // Create feature reward
        const [newReward] = await tx
          .insert(bassCoinsFeatureRewards)
          .values(req.body)
          .returning();

        // Initialize feature stats
        await tx.insert(bassCoinsFeatureStats).values({
          featureId: newReward.featureId,
          totalAwarded: "0",
          timesUsed: 0,
          uniqueUsers: 0,
        });

        return newReward;
      });

      res.json(reward);
    } catch (error) {
      console.error("Error creating feature reward:", error);
      res.status(500).send("Internal server error");
    }
  });

  // Helper function to update feature stats
  async function updateFeatureStats(
    featureId: number,
    amount: string,
    userId: number,
  ) {
    try {
      await db.transaction(async (tx) => {
        // Get current stats
        const [stats] = await tx
          .select()
          .from(bassCoinsFeatureStats)
          .where(eq(bassCoinsFeatureStats.featureId, featureId))
          .limit(1);

        if (stats) {
          // Update total awarded
          const newTotal = (
            parseFloat(stats.totalAwarded) + parseFloat(amount)
          ).toString();

          // Check if user has used this feature before
          const [userTransaction] = await tx
            .select()
            .from(bassCoinsTransactions)
            .where(
              and(
                eq(bassCoinsTransactions.featureId, featureId),
                eq(bassCoinsTransactions.userId, userId),
              ),
            )
            .limit(1);

          await tx
            .update(bassCoinsFeatureStats)
            .set({
              totalAwarded: newTotal,
              timesUsed: stats.timesUsed + 1,
              uniqueUsers: userTransaction
                ? stats.uniqueUsers
                : stats.uniqueUsers + 1,
              lastUsedAt: new Date(),
            })
            .where(eq(bassCoinsFeatureStats.featureId, featureId));
        } else {
          // Create new stats record
          await tx.insert(bassCoinsFeatureStats).values({
            featureId,
            totalAwarded: amount,
            timesUsed: 1,
            uniqueUsers: 1,
            lastUsedAt: new Date(),
          });
        }
      });
    } catch (error) {
      console.error("Error updating feature stats:", error);
    }
  }

  // Modify the existing transaction creation to include stats tracking
  const existingTransactionPost = app.post(
    "/api/bass-coins/transactions",
    async (req, res) => {
      if (!req.user?.id) {
        return res.status(401).send("Unauthorized");
      }

      try {
        const [transaction] = await db
          .insert(bassCoinsTransactions)
          .values({
            ...req.body,
            userId: req.user.id,
          })
          .returning();

        // Update feature stats if it's a feature-based transaction
        if (transaction.featureId) {
          await updateFeatureStats(
            transaction.featureId,
            transaction.amount,
            transaction.userId,
          );
        }

        // Check for milestones
        await checkBassCoinsMinestones(req.user.id);

        // Check for achievements
        await checkAchievements(req.user.id);

        res.json(transaction);
      } catch (error) {
        console.error("Error creating Bass Coins transaction:", error);
        res.status(500).send("Internal server error");
      }
    },
  );

  // Helper function to check achievements
  async function checkAchievements(userId: number) {
    try {
      // Get all active achievements
      const achievements = await db.query.bassCoinsAchievements.findMany({
        where: eq(bassCoinsAchievements.isActive, true),
      });

      // Get user's current balance and stats
      const [balanceResult] = await db.execute<{ sum: string }>(sql`
        SELECT COALESCE(SUM(CASE 
          WHEN transaction_type = 'awarded' OR transaction_type = 'earned' THEN amount::numeric
          WHEN transaction_type = 'spent' THEN -amount::numeric
          ELSE 0
        END), 0) as sum
        FROM bass_coins_transactions
        WHERE user_id = ${userId}
      `);

      const currentBalance = parseFloat(balanceResult.sum);

      // Check each achievement
      for (const achievement of achievements) {
        const requirement = achievement.requirement as {
          type: string;
          value: number;
        };

        let achieved = false;
        switch (requirement.type) {
          case "balance":
            achieved = currentBalance >= requirement.value;
            break;
          case "streak":
            // Get user's current streak from leaderboard
            const [userStreak] = await db
              .select()
              .from(bassCoinsLeaderboard)
              .where(eq(bassCoinsLeaderboard.userId, userId))
              .limit(1);
            achieved = userStreak?.streak >= requirement.value;
            break;
          case "transactions":
            // Count total transactions
            const [transactionCount] = await db
              .select({ count: sql<number>`count(*)` })
              .from(bassCoinsTransactions)
              .where(eq(bassCoinsTransactions.userId, userId));
            achieved = transactionCount.count >= requirement.value;
            break;
        }

        if (achieved) {
          // Check if already earned
          const [existingAchievement] = await db
            .select()
            .from(userAchievements)
            .where(
              and(
                eq(userAchievements.userId, userId),
                eq(userAchievements.achievementId, achievement.id),
              ),
            )
            .limit(1);

          if (!existingAchievement) {
            // Award achievement and Bass Coins
            await db.transaction(async (tx) => {
              // Record achievement
              await tx.insert(userAchievements).values({
                userId,
                achievementId: achievement.id,
              });

              // Award Bass Coins
              await tx.insert(bassCoinsTransactions).values({
                userId,
                amount: achievement.rewardAmount,
                description: `Achievement unlocked: ${achievement.name}`,
                transactionType: "awarded",
              });

              // Create notification
              await tx.insert(notifications).values({
                userId,
                type: "achievement",
                message: `🏆 Achievement Unlocked: ${achievement.name}\nYou've earned ${achievement.rewardAmount} Bass Coins!`,
                metadata: {
                  achievementId: achievement.id,
                  rewardAmount: achievement.rewardAmount,
                },
              });
            });
          }
        }
      }
    } catch (error) {
      console.error("Error checking achievements:", error);
    }
  }
}