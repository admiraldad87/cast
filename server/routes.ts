import { Express, Request, Response } from "express";
import { db } from "./db";
import * as schema from "../shared/schema";
import * as dbSchema from "../db/schema";
import {
  eq,
  desc,
  and,
  like,
  sql,
  asc,
  or,
  count,
  exists,
  inArray,
  isNull,
  not,
} from "drizzle-orm";
import multer from "multer";
import path from "path";
import passport from "passport";
import { AchievementService } from "./achievements";
import { registerDebugRoutes } from "./routes/debug";

export function registerRoutes(app: Express): void {
  // Register debug routes
  registerDebugRoutes(app);

  // Menu items endpoint
  app.get("/api/menu", async (req, res) => {
    try {
      const menuType = req.query.type as string || 'main';
      const isGuest = !req.user || req.user.id === -1;
      
      const menuItems = await db.query.menuItems.findMany({
        where: and(
          eq(dbSchema.menuItems.menuType, menuType),
          or(
            eq(dbSchema.menuItems.permissionLevel, "guest"),
            not(eq(dbSchema.menuItems.permissionLevel, "guest"))
          )
        ),
        orderBy: asc(dbSchema.menuItems.order)
      });
      
      return res.json(menuItems);
    } catch (error) {
      console.error('Error fetching menu items:', error);
      return res.status(500).json({
        error: "Server Error",
        message: "Failed to fetch menu items"
      });
    }
  });
  
  // Casts endpoint
  app.get("/api/casts", async (req, res) => {
    try {
      const sort = req.query.sort as string || 'latest';
      
      // For testing purposes, create some sample data if no casts exist
      const castCount = await db.select({ count: count() }).from(dbSchema.casts);
      
      if (castCount[0].count === 0) {
        console.log('No casts found, creating sample data...');
        // Create some sample categories if needed
        const categoryCount = await db.select({ count: count() }).from(dbSchema.categories);
        let categoryId = null;
        
        if (categoryCount[0].count === 0) {
          const [category] = await db.insert(dbSchema.categories).values({
            name: 'Sample Category',
            description: 'A sample category for testing'
          }).returning();
          categoryId = category.id;
        } else {
          const category = await db.query.categories.findFirst();
          if (category) categoryId = category.id;
        }
        
        // Create sample casts
        await db.insert(dbSchema.casts).values([
          {
            title: 'Sample Cast 1',
            url: 'https://www.youtube.com/watch?v=sample1',
            description: 'This is a sample cast for testing',
            thumbnailUrl: 'https://via.placeholder.com/1280x720',
            categoryId,
            likes: 15,
            views: 100
          },
          {
            title: 'Sample Cast 2',
            url: 'https://www.youtube.com/watch?v=sample2',
            description: 'Another sample cast for testing',
            thumbnailUrl: 'https://via.placeholder.com/1280x720',
            categoryId,
            likes: 8,
            views: 75
          },
          {
            title: 'Sample Cast 3',
            url: 'https://www.youtube.com/watch?v=sample3',
            description: 'Yet another sample cast for testing',
            thumbnailUrl: 'https://via.placeholder.com/1280x720',
            categoryId,
            likes: 22,
            views: 150
          }
        ]);
      }
      
      let casts;
      try {
        // First, try a simple query to check if we can get casts at all
        const basicCasts = await db.query.casts.findMany({
          with: {
            creator: true,
            category: true
          },
          orderBy: sort === 'random' ? sql`RANDOM()` : desc(dbSchema.casts.createdAt)
        });

        console.log('Found casts:', basicCasts.length);
        
        // Map the results to match expected format
        casts = basicCasts.map(cast => ({
          ...cast,
          creator: cast.creator ? {
            id: cast.creator.id,
            name: cast.creator.creator_channel_name,
            username: undefined,
            avatarUrl: cast.creator.avatarUrl,
            creator_channel_name: cast.creator.creator_channel_name,
            creator_channel_description: cast.creator.creator_channel_description
          } : null,
          category: cast.category
        }));
        
        // Format the results to match the expected structure
        const formattedCasts = casts.map(row => ({
          ...row.casts,
          creator: row.creators ? {
            id: row.creators.id,
            name: row.creators.creator_channel_name,
            username: row.creators.creator_channel_name,
            avatarUrl: row.creators.avatarUrl,
            creator_channel_name: row.creators.creator_channel_name,
            creator_channel_description: row.creators.creator_channel_description
          } : null,
          category: row.categories
        }));
        
        return res.json(formattedCasts);
      } catch (dbError) {
        console.error('Database error fetching casts:', dbError);
        
        // Fallback to a simpler query if the join fails
        casts = await db.query.casts.findMany({
          orderBy: sort === 'random' ? sql`RANDOM()` : desc(dbSchema.casts.createdAt)
        });
        
        return res.json(casts);
      }
    } catch (error) {
      console.error('Error fetching casts:', error);
      return res.status(500).json({
        error: "Server Error",
        message: "Failed to fetch casts"
      });
    }
  });
  
  // Endpoint for tracking cast views and click-throughs
  app.post("/api/casts/track", async (req, res) => {
    try {
      const { castId, eventType } = req.body;
      
      if (!castId || !eventType) {
        return res.status(400).json({
          error: "Invalid Request",
          message: "castId and eventType are required"
        });
      }
      
      // Make sure the cast exists
      const cast = await db.query.casts.findFirst({
        where: eq(dbSchema.casts.id, castId)
      });
      
      if (!cast) {
        return res.status(404).json({
          error: "Not Found",
          message: "Cast not found"
        });
      }
      
      // Update the appropriate counter
      if (eventType === 'view') {
        await db.update(dbSchema.casts)
          .set({ views: sql`${dbSchema.casts.views} + 1` })
          .where(eq(dbSchema.casts.id, castId));
      } else if (eventType === 'click-through') {
        await db.update(dbSchema.casts)
          .set({ clickThroughs: sql`${dbSchema.casts.clickThroughs} + 1` })
          .where(eq(dbSchema.casts.id, castId));
      }
      
      return res.json({ success: true });
    } catch (error) {
      console.error('Error tracking cast event:', error);
      return res.status(500).json({
        error: "Server Error",
        message: "Failed to track cast event"
      });
    }
  });
  
  // Endpoint for getting site settings
  app.get("/api/site-settings", async (req, res) => {
    try {
      const settings = await db.query.siteSettings.findFirst();
      return res.json(settings || {
        maintenanceMode: false,
        maintenanceMessage: "Site is under maintenance",
        registrationEnabled: true,
        cacheEnabled: true
      });
    } catch (error) {
      console.error('Error fetching site settings:', error);
      return res.status(500).json({
        error: "Server Error",
        message: "Failed to fetch site settings"
      });
    }
  });
  
  // Admin endpoint for getting and updating site settings
  app.get("/api/admin/site-settings", async (req, res) => {
    try {
      // Check if user is admin
      if (req.user && (req.user as any).isAdmin) {
        const settings = await db.query.siteSettings.findFirst();
        return res.json(settings || {
          maintenanceMode: false,
          maintenanceMessage: "Site is under maintenance",
          registrationEnabled: true,
          cacheEnabled: true
        });
      } else {
        return res.status(403).json({
          error: "Permission Denied",
          message: "You do not have permission to access site settings"
        });
      }
    } catch (error) {
      console.error('Error fetching admin site settings:', error);
      return res.status(500).json({
        error: "Server Error",
        message: "Failed to fetch site settings"
      });
    }
  });
  
  // Admin endpoint for updating site settings
  app.put("/api/admin/site-settings", async (req, res) => {
    try {
      // Check if user is admin
      if (!req.user || !(req.user as any).isAdmin) {
        return res.status(403).json({
          error: "Permission Denied",
          message: "You do not have permission to update site settings"
        });
      }
      
      const { maintenanceMode, maintenanceMessage, registrationEnabled, cacheEnabled } = req.body;
      
      // Get existing settings or create new
      let settings = await db.query.siteSettings.findFirst();
      
      if (settings) {
        // Update existing settings
        await db
          .update(dbSchema.siteSettings)
          .set({
            maintenanceMode: maintenanceMode !== undefined ? maintenanceMode : settings.maintenanceMode,
            maintenanceMessage: maintenanceMessage !== undefined ? maintenanceMessage : settings.maintenanceMessage,
            registrationEnabled: registrationEnabled !== undefined ? registrationEnabled : settings.registrationEnabled,
            cacheEnabled: cacheEnabled !== undefined ? cacheEnabled : settings.cacheEnabled,
            updatedAt: new Date(),
            updatedBy: (req.user as any).id
          })
          .where(eq(dbSchema.siteSettings.id, settings.id))
          .returning();
      } else {
        // Create new settings
        await db
          .insert(dbSchema.siteSettings)
          .values({
            maintenanceMode: maintenanceMode !== undefined ? maintenanceMode : false,
            maintenanceMessage: maintenanceMessage !== undefined ? maintenanceMessage : "Site is under maintenance",
            registrationEnabled: registrationEnabled !== undefined ? registrationEnabled : true,
            cacheEnabled: cacheEnabled !== undefined ? cacheEnabled : true,
            updatedBy: (req.user as any).id
          });
      }
      
      // Get updated settings
      const updatedSettings = await db.query.siteSettings.findFirst();
      
      return res.json(updatedSettings);
    } catch (error) {
      console.error('Error updating site settings:', error);
      return res.status(500).json({
        error: "Server Error",
        message: "Failed to update site settings"
      });
    }
  });
  
  // Endpoint for getting current authenticated user
  app.get("/api/user", (req, res) => {
    // If user is authenticated, return user info
    if (req.user) {
      return res.json(req.user);
    }
    
    // Otherwise return 401 unauthorized
    return res.status(401).json({
      error: "Authentication Required",
      message: "You must be logged in to access this resource"
    });
  });
  
  // Endpoint for getting current user profile
  app.get("/api/me", (req, res) => {
    // If user is authenticated, return user info
    if (req.user) {
      return res.json(req.user);
    }
    
    // For guest users, return a guest profile
    return res.json({
      id: -1,
      username: "guest",
      isAdmin: false,
      role: "guest",
      emailVerified: false
    });
  });
  
  // Endpoint for getting creator profile
  app.get("/api/creators/profile", async (req, res) => {
    try {
      // If user is authenticated
      if (req.user) {
        const userId = (req.user as any).id;
        
        // Check if user has a creator profile - select specific columns to avoid the updated_at column error
        const creator = await db
          .select({
            id: dbSchema.creators.id,
            creator_channel_name: dbSchema.creators.creator_channel_name,
            creator_channel_description: dbSchema.creators.creator_channel_description,
            creator_channel_youtube: dbSchema.creators.creator_channel_youtube,
            creator_channel_tiktok: dbSchema.creators.creator_channel_tiktok,
            creator_channel_instagram: dbSchema.creators.creator_channel_instagram,
            creator_channel_facebook: dbSchema.creators.creator_channel_facebook,
            creator_channel_x: dbSchema.creators.creator_channel_x,
            creator_type: dbSchema.creators.creator_type,
            avatarUrl: dbSchema.creators.avatarUrl,
            owner_id: dbSchema.creators.owner_id,
            followers: dbSchema.creators.followers,
            internal_rating: dbSchema.creators.internal_rating,
            admin_notes: dbSchema.creators.admin_notes,
            createdAt: dbSchema.creators.createdAt
          })
          .from(dbSchema.creators)
          .where(eq(dbSchema.creators.owner_id, userId))
          .execute();
        
        if (creator && creator.length > 0) {
          return res.json(creator[0]);
        }
      }
      
      // Return null if no creator profile found
      return res.json(null);
    } catch (error) {
      console.error('Error fetching creator profile:', error);
      return res.status(500).json({
        error: "Server Error",
        message: "Failed to fetch creator profile"
      });
    }
  });
  
  // Endpoint for fetching user achievements
  app.get("/api/achievements", async (req, res) => {
    try {
      // Check if user is authenticated
      if (!req.user) {
        return res.status(401).json({
          error: "Authentication Required",
          message: "You must be logged in to view achievements",
        });
      }

      const userId = req.user.id;
      
      // Get user achievements using the AchievementService
      const achievements = await AchievementService.getUserAchievements(userId);
      
      res.json(achievements);
    } catch (error) {
      console.error('Error fetching achievements:', error);
      res.status(500).json({
        error: "Server Error",
        message: "Failed to fetch achievements"
      });
    }
  });
  
  // Endpoint for fetching creator achievements
  app.get("/api/creators/:id/achievements", async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      
      if (isNaN(creatorId)) {
        return res.status(400).json({
          error: "Invalid Request",
          message: "Invalid creator ID"
        });
      }
      
      // Get creator from database
      const creator = await db.query.creators.findFirst({
        where: eq(dbSchema.creators.id, creatorId),
      });
      
      if (!creator) {
        return res.status(404).json({
          error: "Not Found",
          message: "Creator not found"
        });
      }
      
      // If creator has an owner, get achievements for that user
      if (creator.owner_id) {
        const achievements = await AchievementService.getUserAchievements(creator.owner_id);
        return res.json(achievements);
      }
      
      // If no owner, return empty array
      return res.json([]);
    } catch (error) {
      console.error('Error fetching creator achievements:', error);
      res.status(500).json({
        error: "Server Error",
        message: "Failed to fetch creator achievements"
      });
    }
  });
  
  // Endpoint for getting user's notifications
  app.get("/api/notifications", async (req, res) => {
    try {
      // If user is not authenticated, return empty array
      if (!req.user) {
        return res.json([]);
      }
      
      const userId = (req.user as any).id;
      
      // Get notifications for user
      const notifications = await db.query.notifications.findMany({
        where: eq(dbSchema.notifications.userId, userId),
        orderBy: desc(dbSchema.notifications.createdAt),
        limit: 10
      });
      
      return res.json(notifications);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      return res.status(500).json({
        error: "Server Error",
        message: "Failed to fetch notifications"
      });
    }
  });
  
  // Endpoint for getting top creators
  app.get("/api/creators/top", async (req, res) => {
    try {
      // Get top creators ordered by internal_rating
      const topCreators = await db.query.creators.findMany({
        orderBy: desc(dbSchema.creators.internal_rating),
        limit: 5,
        with: {
          // Include the latest cast for each creator
          casts: {
            limit: 1,
            orderBy: desc(dbSchema.casts.createdAt)
          }
        }
      });
      
      // Format the response to include latestCast
      const formattedCreators = topCreators.map(creator => {
        return {
          ...creator,
          latestCast: creator.casts?.[0] || null,
          casts: undefined // Don't include all casts
        };
      });
      
      return res.json(formattedCreators);
    } catch (error) {
      console.error('Error fetching top creators:', error);
      return res.status(500).json({
        error: "Server Error",
        message: "Failed to fetch top creators"
      });
    }
  });

  // Endpoint for getting user's bass coins balance
  app.get("/api/user/bass-coins", async (req, res) => {
    try {
      // If user is not authenticated, return 0 balance
      if (!req.user) {
        return res.json({ balance: 0 });
      }
      
      const userId = (req.user as any).id;
      
      // Get bass coins balance for user
      const balance = await db.query.bassCoinsBalance.findFirst({
        where: eq(dbSchema.bassCoinsBalance.userId, userId)
      });
      
      if (balance) {
        return res.json({ balance: balance.balance });
      }
      
      // If no balance found, return 0
      return res.json({ balance: 0 });
    } catch (error) {
      console.error('Error fetching bass coins balance:', error);
      return res.status(500).json({
        error: "Server Error",
        message: "Failed to fetch bass coins balance"
      });
    }
  });
}