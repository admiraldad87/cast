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

      const result = await db.execute(sql`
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

  // GET /api/follows - Get list of users the current user follows
  app.get("/api/follows", verifyToken, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const result = await db.execute(sql`
        SELECT 
          uf.id,
          uf.created_at,
          u.id as user_id,
          u.username,
          u.avatar_url
        FROM user_follows uf
        JOIN users u ON uf.following_id = u.id
        WHERE uf.follower_id = ${req.user.id}
        ORDER BY uf.created_at DESC
      `);

      res.json(result.rows);
    } catch (error) {
      console.error("Error fetching follows:", error);
      res.status(500).json({ error: "Failed to fetch follows" });
    }
  });

  // GET /api/followers - Get list of users following the current user
  app.get("/api/followers", verifyToken, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const result = await db.execute(sql`
        SELECT 
          uf.id,
          uf.created_at,
          u.id as user_id,
          u.username,
          u.avatar_url
        FROM user_follows uf
        JOIN users u ON uf.follower_id = u.id
        WHERE uf.following_id = ${req.user.id}
        ORDER BY uf.created_at DESC
      `);

      res.json(result.rows);
    } catch (error) {
      console.error("Error fetching followers:", error);
      res.status(500).json({ error: "Failed to fetch followers" });
    }
  });

  // GET /api/following - Get list of users the current user is following (alias for /api/follows)
  app.get("/api/following", verifyToken, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const result = await db.execute(sql`
        SELECT 
          uf.id,
          uf.created_at,
          u.id as user_id,
          u.username,
          u.avatar_url
        FROM user_follows uf
        JOIN users u ON uf.following_id = u.id
        WHERE uf.follower_id = ${req.user.id}
        ORDER BY uf.created_at DESC
      `);

      res.json(result.rows);
    } catch (error) {
      console.error("Error fetching following:", error);
      res.status(500).json({ error: "Failed to fetch following" });
    }
  });

  // POST /api/users/follow - Follow a user
  app.post("/api/users/follow", verifyToken, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const { userId } = req.body;

      if (!userId) {
        return res.status(400).json({ error: "User ID is required" });
      }

      if (userId === req.user.id) {
        return res.status(400).json({ error: "Cannot follow yourself" });
      }

      // Check if target user exists
      const userCheck = await db.execute(sql`
        SELECT id FROM users WHERE id = ${userId}
      `);

      if (userCheck.rows.length === 0) {
        return res.status(404).json({ error: "User not found" });
      }

      // Check if already following
      const existingFollow = await db.execute(sql`
        SELECT id FROM user_follows 
        WHERE follower_id = ${req.user.id} AND following_id = ${userId}
      `);

      if (existingFollow.rows.length > 0) {
        return res.status(400).json({ error: "Already following this user" });
      }

      // Create follow relationship
      const result = await db.execute(sql`
        INSERT INTO user_follows (follower_id, following_id, created_at)
        VALUES (${req.user.id}, ${userId}, NOW())
        RETURNING id, created_at
      `);

      res.status(201).json({
        message: "Successfully followed user",
        follow: result.rows[0]
      });
    } catch (error) {
      console.error("Error following user:", error);
      res.status(500).json({ error: "Failed to follow user" });
    }
  });

  // POST /api/users/unfollow - Unfollow a user
  app.post("/api/users/unfollow", verifyToken, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const { userId } = req.body;

      if (!userId) {
        return res.status(400).json({ error: "User ID is required" });
      }

      // Check if currently following
      const existingFollow = await db.execute(sql`
        SELECT id FROM user_follows 
        WHERE follower_id = ${req.user.id} AND following_id = ${userId}
      `);

      if (existingFollow.rows.length === 0) {
        return res.status(400).json({ error: "Not following this user" });
      }

      // Remove follow relationship
      await db.execute(sql`
        DELETE FROM user_follows 
        WHERE follower_id = ${req.user.id} AND following_id = ${userId}
      `);

      res.json({ message: "Successfully unfollowed user" });
    } catch (error) {
      console.error("Error unfollowing user:", error);
      res.status(500).json({ error: "Failed to unfollow user" });
    }
  });

  // GET /api/users/:userId/followers - Get followers for a specific user
  app.get("/api/users/:userId/followers", verifyToken, async (req, res) => {
    try {
      const { userId } = req.params;

      const result = await db.execute(sql`
        SELECT 
          uf.id,
          uf.created_at,
          u.id as user_id,
          u.username,
          u.avatar_url
        FROM user_follows uf
        JOIN users u ON uf.follower_id = u.id
        WHERE uf.following_id = ${userId}
        ORDER BY uf.created_at DESC
      `);

      res.json(result.rows);
    } catch (error) {
      console.error("Error fetching user followers:", error);
      res.status(500).json({ error: "Failed to fetch user followers" });
    }
  });

  // GET /api/users/:userId/following - Get users a specific user is following
  app.get("/api/users/:userId/following", verifyToken, async (req, res) => {
    try {
      const { userId } = req.params;

      const result = await db.execute(sql`
        SELECT 
          uf.id,
          uf.created_at,
          u.id as user_id,
          u.username,
          u.avatar_url
        FROM user_follows uf
        JOIN users u ON uf.following_id = u.id
        WHERE uf.follower_id = ${userId}
        ORDER BY uf.created_at DESC
      `);

      res.json(result.rows);
    } catch (error) {
      console.error("Error fetching user following:", error);
      res.status(500).json({ error: "Failed to fetch user following" });
    }
  });
}