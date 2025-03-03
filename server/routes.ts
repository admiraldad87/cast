import { Express, Request, Response } from "express";
import { db } from "./db";
import * as schema from "../shared/schema";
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

export function registerRoutes(app: Express): void {
  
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
}