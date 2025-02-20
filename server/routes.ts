import type { Express } from "express";
import { createServer, type Server as HTTPServer } from "http";
import { db } from "@db";
import {
  users,
  tutorialTemplates,
  tutorialPages,
  userTutorialProgress,
  bassCoinsTransactions,
  notifications,
  siteSettings,
} from "@shared/schema";
import { requireAdmin } from "./middleware/require-admin";
import { checkPermission } from "./middleware/check-permission";
import { eq, and, sql } from "drizzle-orm";
import { setupAuth } from "./auth";
import multer from "multer";
import { randomBytes } from "crypto";
import path from "path";
import fs from "fs/promises";

// Configure multer for file uploads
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
      return res.status(401).send("991 - Unauthorized");
    }

    try {
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, req.user.id))
        .limit(1);

      if (!user) {
        return res.status(404).send("User not found");
      }

      if (!user.emailVerified) {
        return res.status(400).send("Email not verified");
      }

      res.json({
        completed: user.onboarding_completed || false,
        emailVerified: user.emailVerified || false,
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
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, req.user.id))
        .limit(1);

      if (!user) {
        return res.status(404).send("User not found");
      }

      if (!user.emailVerified) {
        return res
          .status(400)
          .send("Email must be verified to complete onboarding");
      }

      if (user.onboardingCompleted) {
        return res.status(400).send("Onboarding already completed");
      }

      const result = await db.transaction(async (tx) => {
        console.log("Starting transaction for user:", req.user?.id);

        // First insert the Bass Coins transaction
        const transactionData = {
          userId: req.user!.id,
          amount: "300.00",
          description: "Welcome bonus - Bass Coins tutorial completed",
          transactionType: "awarded"
        };

        console.log("Attempting to insert transaction with data:", transactionData);

        const [transaction] = await tx
          .insert(bassCoinsTransactions)
          .values(transactionData)
          .returning();

        console.log("Bass Coins transaction created:", transaction);

        // Then update the user's onboarding status
        const [updatedUser] = await tx
          .update(users)
          .set({ onboardingCompleted: true })
          .where(eq(users.id, req.user!.id))
          .returning();

        console.log("User onboarding status updated:", updatedUser);

        return { user: updatedUser, transaction };
      });

      res.json({
        message: "Onboarding completed successfully",
        reward: 300,
        user: result.user,
      });
    } catch (error) {
      console.error("Error completing onboarding:", error);
      res.status(500).json({
        error: "Failed to complete onboarding",
        details: error.message
      });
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

  app.post(
    "/api/collections/:collectionId/follows",
    checkPermission("feature", "follow_collection"),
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
    },
  );

  app.delete(
    "/api/collections/:collectionId/follows",
    checkPermission("feature", "follow_collection"),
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
    },
  );

  app.get("/api/casts", async (req, res) => {
    try {
      // Implement cast retrieval logic here when needed
      res.json([]);
    } catch (error) {
      console.error("Error fetching casts:", error);
      res.status(500).json({
        error: "Failed to fetch casts",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Tutorial management routes 
  app.get("/api/admin/tutorial-templates", requireAdmin, async (req, res) => {
    try {
      const templates = await db.query.tutorialTemplates.findMany({
        with: {
          pages: true,
          creator: true,
        },
        orderBy: (templates, { desc }) => [desc(templates.createdAt)],
      });

      res.json(templates);
    } catch (error) {
      console.error("Error fetching tutorial templates:", error);
      res.status(500).send("Failed to fetch tutorial templates");
    }
  });

  app.post("/api/admin/tutorial-templates", requireAdmin, async (req, res) => {
    try {
      const result = await db.transaction(async (tx) => {
        // Create the tutorial template
        const [template] = await tx
          .insert(tutorialTemplates)
          .values({
            name: req.body.name,
            description: req.body.description,
            rewardAmount: req.body.rewardAmount,
            createdBy: req.user!.id,
            isActive: true,
          })
          .returning();

        // Create pages if provided
        if (req.body.pages && Array.isArray(req.body.pages)) {
          const pages = await Promise.all(
            req.body.pages.map((page: any, index: number) =>
              tx
                .insert(tutorialPages)
                .values({
                  templateId: template.id,
                  pageNumber: index + 1,
                  title: page.title,
                  content: page.content,
                  highlightElement: page.highlightElement,
                })
                .returning()
            )
          );

          return { template, pages };
        }

        return { template };
      });

      res.json(result);
    } catch (error) {
      console.error("Error creating tutorial template:", error);
      res.status(500).json({
        error: "Failed to create tutorial template",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  app.post("/api/tutorials/:templateId/complete", async (req, res) => {
    if (!req.user?.id) {
      return res.status(401).send("Unauthorized");
    }

    try {
      const templateId = parseInt(req.params.templateId);
      if (isNaN(templateId)) {
        return res.status(400).send("Invalid template ID");
      }

      const result = await db.transaction(async (tx) => {
        // Get the tutorial template
        const [template] = await tx
          .select()
          .from(tutorialTemplates)
          .where(eq(tutorialTemplates.id, templateId))
          .limit(1);

        if (!template) {
          throw new Error("Tutorial template not found");
        }

        // Check if user has already completed this tutorial
        const [progress] = await tx
          .select()
          .from(userTutorialProgress)
          .where(
            and(
              eq(userTutorialProgress.userId, req.user!.id),
              eq(userTutorialProgress.templateId, templateId),
            ),
          )
          .limit(1);

        if (progress?.completed) {
          throw new Error("Tutorial already completed");
        }

        // Create or update progress
        const [updatedProgress] = await tx
          .insert(userTutorialProgress)
          .values({
            userId: req.user!.id,
            templateId,
            completed: true,
            rewardClaimed: true,
            completedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: [userTutorialProgress.userId, userTutorialProgress.templateId],
            set: {
              completed: true,
              rewardClaimed: true,
              completedAt: new Date(),
            },
          })
          .returning();

        // Award Bass Coins if there's a reward
        if (template.rewardAmount) {
          const [transaction] = await tx
            .insert(bassCoinsTransactions)
            .values({
              userId: req.user!.id,
              amount: template.rewardAmount,
              description: `Completed tutorial: ${template.name}`,
              transactionType: "awarded",
            })
            .returning();

          // Create notification
          await tx
            .insert(notifications)
            .values({
              userId: req.user!.id,
              type: "tutorial_reward",
              message: `You've earned ${template.rewardAmount} Bass Coins for completing the tutorial: ${template.name}!`,
              metadata: {
                tutorialId: template.id,
                tutorialName: template.name,
                rewardAmount: template.rewardAmount,
                transactionId: transaction.id,
              },
            });

          return { progress: updatedProgress, transaction };
        }

        return { progress: updatedProgress };
      });

      res.json(result);
    } catch (error) {
      console.error("Error completing tutorial:", error);
      res.status(500).json({
        error: "Failed to complete tutorial",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });
}