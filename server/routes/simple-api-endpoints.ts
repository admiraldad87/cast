import type { Express } from "express";
import { db } from "@db/index";
import { sql } from "drizzle-orm";
import { verifyToken } from "../jwt-auth";

export function registerSimpleApiEndpoints(app: Express) {
  // GET /api/comments - Get all comments
  app.get("/api/comments", verifyToken, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = (page - 1) * limit;

      const result = await db.execute(`
        SELECT 
          c.id,
          c.content,
          c.created_at,
          c.updated_at,
          u.id as user_id,
          u.username,
          u.avatar_url,
          cs.id as cast_id,
          cs.title as cast_title
        FROM comments c
        LEFT JOIN users u ON c.user_id = u.id
        LEFT JOIN casts cs ON c.cast_id = cs.id
        ORDER BY c.created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `);

      res.json(result.rows);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ error: "Failed to fetch comments" });
    }
  });

  // POST /api/comments - Create a new comment
  app.post("/api/comments", verifyToken, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const { content, castId } = req.body;

      if (!content || !castId) {
        return res.status(400).json({ error: "Content and cast ID are required" });
      }

      if (content.trim().length === 0) {
        return res.status(400).json({ error: "Comment content cannot be empty" });
      }

      // Verify the cast exists
      const castCheck = await db.execute(sql`
        SELECT id FROM casts WHERE id = ${castId}
      `);
      
      if (castCheck.rows.length === 0) {
        return res.status(404).json({ error: "Cast not found" });
      }

      // Create the comment
      const result = await db.execute(sql`
        INSERT INTO comments (content, user_id, cast_id, created_at, updated_at)
        VALUES (${content.trim()}, ${req.user.id}, ${castId}, NOW(), NOW())
        RETURNING id, content, created_at, updated_at
      `);

      // Get the complete comment with user information
      const completeResult = await db.execute(sql`
        SELECT 
          c.id,
          c.content,
          c.created_at,
          c.updated_at,
          u.id as user_id,
          u.username,
          u.avatar_url,
          cast.id as cast_id,
          cast.title as cast_title
        FROM comments c
        LEFT JOIN users u ON c.user_id = u.id
        LEFT JOIN casts cast ON c.cast_id = cast.id
        WHERE c.id = ${result.rows[0].id}
      `);

      res.status(201).json(completeResult.rows[0]);
    } catch (error) {
      console.error("Error creating comment:", error);
      res.status(500).json({ error: "Failed to create comment" });
    }
  });

  // GET /api/comments/recent - Get recent comments
  app.get("/api/comments/recent", verifyToken, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      
      const result = await db.execute(`
        SELECT 
          c.id,
          c.content,
          c.created_at,
          c.updated_at,
          u.id as user_id,
          u.username,
          u.avatar_url,
          cs.id as cast_id,
          cs.title as cast_title
        FROM comments c
        LEFT JOIN users u ON c.user_id = u.id
        LEFT JOIN casts cs ON c.cast_id = cs.id
        ORDER BY c.created_at DESC
        LIMIT ${limit}
      `);

      res.json(result.rows);
    } catch (error) {
      console.error("Error fetching recent comments:", error);
      res.status(500).json({ error: "Failed to fetch recent comments" });
    }
  });

  // GET /api/collection-follows - Get collection follows
  app.get("/api/collection-follows", verifyToken, async (req, res) => {
    try {
      const result = await db.execute(`
        SELECT 
          cf.id,
          cf.user_id,
          cf.collection_id,
          cf.created_at,
          u.username,
          u.avatar_url,
          c.name as collection_name,
          c.description as collection_description
        FROM collection_follows cf
        LEFT JOIN users u ON cf.user_id = u.id
        LEFT JOIN collections c ON cf.collection_id = c.id
        ORDER BY cf.created_at DESC
      `);

      res.json(result.rows);
    } catch (error) {
      console.error("Error fetching collection follows:", error);
      res.status(500).json({ error: "Failed to fetch collection follows" });
    }
  });

  // Follow/unfollow routes removed - these are now handled by the dedicated follows-routes.ts file
  // to prevent route conflicts and ensure proper functionality
}