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
}