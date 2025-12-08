import type { Express } from "express";
import { db } from "@db/index";
import { eq, desc, sql, and } from "drizzle-orm";
import { requireAuth } from "../middleware/session-auth";

// Import from the actual database schema files
import { users } from "@db/schema";
import { creators, creatorFollowers } from "@db/schema";

export function registerFollowRoutes(app: Express) {
  // GET /api/follows - Get list of users the current user follows
  app.get("/api/follows", requireAuth, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const follows = await db.execute(sql`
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

      res.json(follows.rows);
    } catch (error) {
      console.error("Error fetching follows:", error);
      res.status(500).json({ error: "Failed to fetch follows" });
    }
  });

  // GET /api/followers - Get list of users following the current user
  app.get("/api/followers", requireAuth, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const followers = await db.execute(sql`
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

      res.json(followers.rows);
    } catch (error) {
      console.error("Error fetching followers:", error);
      res.status(500).json({ error: "Failed to fetch followers" });
    }
  });

  // GET /api/following - Get list of users the current user is following (alias for /api/follows)
  app.get("/api/following", requireAuth, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const following = await db.execute(sql`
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

      res.json(following.rows);
    } catch (error) {
      console.error("Error fetching following:", error);
      res.status(500).json({ error: "Failed to fetch following" });
    }
  });

  // GET /api/user/followers - Get followers for the current user (same as /api/followers)
  app.get("/api/user/followers", requireAuth, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const followers = await db.execute(sql`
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

      res.json(followers.rows);
    } catch (error) {
      console.error("Error fetching user followers:", error);
      res.status(500).json({ error: "Failed to fetch user followers" });
    }
  });

  // GET /api/user/following - Get users the current user is following
  app.get("/api/user/following", requireAuth, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const following = await db.execute(sql`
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

      res.json(following.rows);
    } catch (error) {
      console.error("Error fetching user following:", error);
      res.status(500).json({ error: "Failed to fetch user following" });
    }
  });

  // POST /api/users/follow - Follow a user
  app.post("/api/users/follow", requireAuth, async (req, res) => {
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
      const targetUser = await db.execute(sql`
        SELECT id FROM users WHERE id = ${userId}
      `);

      if (targetUser.rows.length === 0) {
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
  app.post("/api/users/unfollow", requireAuth, async (req, res) => {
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
  app.get("/api/users/:userId/followers", requireAuth, async (req, res) => {
    try {
      const { userId } = req.params;

      const followers = await db.execute(sql`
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

      res.json(followers.rows);
    } catch (error) {
      console.error("Error fetching user followers:", error);
      res.status(500).json({ error: "Failed to fetch user followers" });
    }
  });

  // GET /api/users/:userId/following - Get users a specific user is following
  app.get("/api/users/:userId/following", requireAuth, async (req, res) => {
    try {
      const { userId } = req.params;

      const following = await db.execute(sql`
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

      res.json(following.rows);
    } catch (error) {
      console.error("Error fetching user following:", error);
      res.status(500).json({ error: "Failed to fetch user following" });
    }
  });

  // GET /api/follow-counts/:userId - Get follow counts for a user
  app.get("/api/follow-counts/:userId", requireAuth, async (req, res) => {
    try {
      const { userId } = req.params;

      const counts = await db.execute(sql`
        SELECT 
          (SELECT COUNT(*) FROM user_follows WHERE following_id = ${userId}) as followers_count,
          (SELECT COUNT(*) FROM user_follows WHERE follower_id = ${userId}) as following_count
      `);

      res.json(counts.rows[0]);
    } catch (error) {
      console.error("Error fetching follow counts:", error);
      res.status(500).json({ error: "Failed to fetch follow counts" });
    }
  });
}