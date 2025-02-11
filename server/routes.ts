import type { Express, Request, Response, NextFunction } from "express";
import express from "express";
import multer from "multer";
import { randomBytes } from "crypto";
import path from "path";
import fs from "fs/promises";
import { format } from 'date-fns';
import statisticsRouter from './routes/statistics';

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
  counties,
  permissions,
  blogCategories,
  blogs,
  blogPermissions,
  featurePermissions,
  bassCoinsTransactions,
  bassCoinsFeatureRewards,
  siteSettings
} from "@db/schema";
import { eq, and, ne, like, sql, or } from "drizzle-orm";
import { setupAuth } from "./auth";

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

// Admin middleware
function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    return res.status(403).send("Forbidden - Not authenticated");
  }

  if (!req.user.isAdmin) {
    return res.status(403).send("Forbidden - Not authorized");
  }

  next();
}

export function registerRoutes(app: Express): void {
  // Mount the statistics router
  app.use('/api/statistics', statisticsRouter);

  // Global error handler
  app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    console.error('Global error:', err);
    res.status(500).json({
      error: err.message || 'Internal Server Error',
      status: 500
    });
  });

  setupAuth(app);

  // Collection routes
  app.get("/api/collections", async (req: Request, res: Response) => {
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

  // Delete cast endpoint with proper error handling
  app.delete("/api/admin/casts/:id", requireAdmin, async (req: Request, res: Response) => {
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

      // Begin transaction
      await db.transaction(async (tx) => {
        // Delete related records first
        await tx.delete(collectionItems).where(eq(collectionItems.castId, castId));
        await tx.delete(comments).where(eq(comments.castId, castId));
        // Finally delete the cast
        await tx.delete(casts).where(eq(casts.id, castId));
      });

      res.json({ message: "Cast deleted successfully" });
    } catch (error) {
      console.error("Error deleting cast:", error);
      res.status(500).send("Failed to delete cast");
    }
  });

  // Delete creek endpoint with proper error handling
  app.delete("/api/admin/creeks/:id", requireAdmin, async (req: Request, res: Response) => {
    const creekId = parseInt(req.params.id);
    if (isNaN(creekId)) {
      return res.status(400).send("Invalid creek ID");
    }

    try {
      await db.delete(creeks).where(eq(creeks.id, creekId));
      res.json({ message: "Creek deleted successfully" });
    } catch (error) {
      console.error("Error deleting creek:", error);
      res.status(500).send("Failed to delete creek");
    }
  });

  // Add static file serving
  app.use("/uploads", express.static("uploads"));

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
              userId: req.user.id,              creatorId: creatorId ? parseInt(creatorId) : null,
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
      console.error("Error in bulk import:", error);
      res.status(500).json({
        error: "Failed to process bulk import",
        details: error instanceof Error ? error.message : "Unknown error occurred"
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
        return res.status(400).json({
          error: "Duplicate cast",
          message: "This video has already been shared",
          existingCastId: existingCast.id
        });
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
  app.get("/api/menu", async (req: Request, res: Response) => {
    try {
      const menuType = req.query.type as string || "main";
      const menuItemsList = await db.query.menuItems.findMany({
        where: eq(menuItems.menuType, menuType),
        orderBy: (menuItems, { asc }) => [asc(menuItems.order)],
      });

      res.json(menuItemsList);
    } catch (error) {
      console.error("Error fetching menu items:", error);
      res.status(500).json({ error: "Failed to fetch menu items" });
    }
  });

  app.get("/api/admin/menu", requireAdmin, async (_req: Request, res: Response) => {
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

  app.post("/api/admin/menu", requireAdmin, async (req: Request, res: Response) => {
    try {
      const menuData = {
        label: req.body.label,
        url: req.body.url,
        icon: req.body.icon || null,
        menuType: req.body.menuType || 'main',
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

  app.put("/api/admin/menu/:id", requireAdmin, async (req: Request, res: Response) => {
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

  app.delete("/api/admin/menu/:id", requireAdmin, async (req: Request, res: Response) => {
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


  // Add Menu Reorder Route
  app.put("/api/admin/menu/reorder", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { items } = req.body;

      if (!Array.isArray(items)) {
        return res.status(400).json({ error: "Invalid items format" });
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
      console.error("Error reordering menu items:", error);
      res.status(500).json({ error: "Failed to reorder menu items" });
    }
  });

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
      const categoryId = req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined;
      const page = parseInt(req.query.page as string) || 1;
      const perPage = parseInt(req.query.perPage as string) || 10;
      const offset = (page - 1) * perPage;

      let whereConditions = [];
      if (search) {
        whereConditions.push(or(
          like(blogs.title, `%${search}%`),
          like(blogs.content, `%${search}%`)
        ));
      }
      if (status) {
        whereConditions.push(eq(blogs.status, status));
      }
      if (categoryId) {
        whereConditions.push(eq(blogs.categoryId, categoryId));
      }

      const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;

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
  app.get("/api/admin/blog-permissions/:blogId", requireAdmin, async (req, res) => {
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
  });

  app.put("/api/admin/blog-permissions/:blogId", requireAdmin, async (req, res) => {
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
  });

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

  app.put("/api/admin/feature-permissions/:id", requireAdmin, async (req, res) => {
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

  app.get("/api/admin/statistics", requireAdmin, async (_req, res) => {
    try {
      // Get current stats
      const [totalUsers] = await db
        .select({ count: sql<number>`count(*)` })
        .from(users);

      const [totalCasts] = await db
        .select({ count: sql<number>`count(*)` })
        .from(casts);

      const [totalLikes] = await db
        .select({ sum: sql<number>`sum(likes)` })
        .from(casts);

      const [totalComments] = await db
        .select({ count: sql<number>`count(*)` })
        .from(comments);

      // Get active users (users who have interacted in the last 24 hours)
      const activeUsers = await db
        .select()
        .from(users)
        .where(sql`last_login > now() - interval '24 hours'`);

      // Calculate engagement rate
      const engagementRate = totalUsers.count > 0
        ? ((activeUsers.length / totalUsers.count) * 100).toFixed(1)
        : 0;

      // Get historical data
      const historicalData = await db.query.statistics.findMany({
        orderBy: (statistics, { asc }) => [asc(statistics.date)],
        limit: 30, // Last 30 days
      });

      // Get top categories
      const topCategories = await db
        .select({
          name: categories.name,
          count: sql<number>`count(*)`
        })
        .from(casts)
        .leftJoin(categories, eq(casts.categoryId, categories.id))
        .groupBy(categories.name)
        .orderBy(sql`count(*) desc`)
        .limit(10);


      // Calculate growth rates from historical data
      //const sevenDaysAgo = subDays(new Date(), 7);
      //const fourteenDaysAgo = subDays(new Date(), 14);

      //const [sevenDayStats] = await db
      //  .select({
      //    users: sql<number>`count(*)`
      //  })
      //  .from(users)
      //  .where(sql`created_at > ${sevenDaysAgo}`);

      //const [fourteenDayStats] = await db
      //  .select({
      //    users: sql<number>`count(*)`
      //  })
      //  .from(users)
      //  .where(sql`created_at > ${fourteenDaysAgo}`);

      const stats = {
        current: {
          totalUsers: Number(totalUsers.count) || 0,
          totalCasts: Number(totalCasts.count) || 0,
          totalLikes: Number(totalLikes.sum) || 0,
          totalComments: Number(totalComments.count) || 0,
          activeUsers: activeUsers.length,
          engagementRate: Number(engagementRate),
          topCategories: Object.fromEntries(
            topCategories.map(c => [c.name || 'Uncategorized', Number(c.count)])
          ),
          sevenDayGrowth: {
            users: 0,
            casts: 0
          },
          fourteenDayGrowth: {
            users: 0,
            casts: 0
          }
        },
        historical: historicalData
      };

      res.json(stats);
    } catch (error) {
      console.error('Error fetching statistics:', error);
      res.status(500).send('Failed to fetch statistics');
    }
  });

  app.get("/api/admin/permissions", requireAdmin, async (req, res) => {
    try {
      const type = req.query.type || 'page';
      const perms = await db
        .select()
        .from(permissions)
        .where(eq(permissions.type, type as string));
      res.json(perms);
    } catch (error) {
      console.error('Error fetching permissions:', error);
      res.status(500).send('Failed to fetch permissions');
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
          total: sql<number>`sum(amount)`
        })
        .from(bassCoinsTransactions)
        .where(
          and(
            eq(bassCoinsTransactions.userId, userId),
            sql`date(created_at) = ${format(today, 'yyyy-MM-dd')}`
          )
        );

      const dailyLimit = 1000; // TODO: Make this configurable in admin settings
      if ((dailyTotal[0]?.total || 0) + amount > dailyLimit) {
        return res.status(400).send(`Daily limit of ${dailyLimit} Bass Coins would be exceeded`);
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
        orderBy: (bassCoinsTransactions, { desc }) => [desc(bassCoinsTransactions.createdAt)],
        with: {
          awardedBy: true
        }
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
          balance: sql<number>`coalesce(sum(amount), 0)`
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
  app.put("/api/admin/permissions/:id/reward", requireAdmin, async (req, res) => {
    try {
      const permissionId = parseInt(req.params.id);
      const { rewardAmount } = req.body;

      if (isNaN(permissionId)) {
        return res.status(400).send("Invalid permission ID");
      }

      // Validate reward amount
      const numericReward = Number(rewardAmount);
      if (isNaN(numericReward) || numericReward < 0) {
        return res.status(400).send("Invalid reward amount. Must be a non-negative number.");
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
            eq(permissions.type, 'feature')
          )
        )
        .limit(1)
        .then(rows => rows[0]);

      if (!permission) {
        return res.status(404).send("Feature permission not found");
      }

      // Update or insert the reward
      const existingReward = await db
        .select()
        .from(bassCoinsFeatureRewards)
        .where(eq(bassCoinsFeatureRewards.featureId, permissionId))
        .limit(1);

      let updatedReward;
      if (existingReward.length > 0) {
        [updatedReward] = await db
          .update(bassCoinsFeatureRewards)
          .set({
            rewardAmount: formattedReward,
            updatedAt: new Date()
          })
          .where(eq(bassCoinsFeatureRewards.featureId, permissionId))
          .returning();
      } else {
        [updatedReward] = await db
          .insert(bassCoinsFeatureRewards)
          .values({
            featureId: permissionId,
            rewardAmount: formattedReward,
            isActive: true,
            cooldownMinutes: 0,
            updatedAt: new Date()
          })
          .returning();
      }

      // Get the complete updated permission with reward
      const [permissionWithReward] = await db
        .select({
          ...permissions,
          bassCoinsReward: bassCoinsFeatureRewards
        })
        .from(permissions)
        .leftJoin(
          bassCoinsFeatureRewards,
          eq(bassCoinsFeatureRewards.featureId, permissions.id)
        )
        .where(eq(permissions.id, permissionId))
        .limit(1);

      res.json(permissionWithReward);
    } catch (error: any) {
      console.error("Error updating Bass Coins reward:", error);
      res.status(500).send(error.message || "Failed to update reward");
    }
  });

  // Site Settings Routes
  app.get("/api/admin/site-settings", requireAdmin, async (_req: Request, res: Response) => {
    try {
      const [settings] = await db
        .select()
        .from(siteSettings)
        .limit(1);

      if (!settings) {
        // Create default settings if none exist
        const [newSettings] = await db
          .insert(siteSettings)
          .values({
            id: 1,
            databaseCaching: true,
            templateCaching: true,
          })
          .returning();

        return res.json(newSettings);
      }

      res.json(settings);
    } catch (error) {
      console.error("Error fetching site settings:", error);
      res.status(500).json({ error: "Failed to fetch site settings" });
    }
  });

  app.put("/api/admin/site-settings", requireAdmin, async (req: Request, res: Response) => {
    try {
      const [settings] = await db
        .update(siteSettings)
        .set(req.body)
        .where(eq(siteSettings.id, 1))
        .returning();

      if (!settings) {
        return res.status(404).json({ error: "Settings not found" });
      }

      res.json(settings);
    } catch (error) {
      console.error("Error updating site settings:", error);
      res.status(500).json({ error: "Failed to update site settings" });
    }
  });
}