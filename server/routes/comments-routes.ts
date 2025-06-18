import type { Express } from "express";
import { db } from "@db/index";
import { eq, desc, sql } from "drizzle-orm";
import { verifyToken } from "../jwt-auth";

export function registerCommentRoutes(app: Express) {
  // GET /api/comments - Get all comments with user and cast information
  app.get("/api/comments", verifyToken, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = (page - 1) * limit;

      const commentsData = await db
        .select({
          id: comments.id,
          content: comments.content,
          createdAt: comments.createdAt,
          updatedAt: comments.updatedAt,
          user: {
            id: users.id,
            username: users.username,
            avatarUrl: users.avatarUrl,
          },
          cast: {
            id: casts.id,
            title: casts.title,
          },
        })
        .from(comments)
        .leftJoin(users, eq(comments.userId, users.id))
        .leftJoin(casts, eq(comments.castId, casts.id))
        .orderBy(desc(comments.createdAt))
        .limit(limit)
        .offset(offset);

      res.json(commentsData);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ error: "Failed to fetch comments" });
    }
  });

  // GET /api/comments/recent - Get recent comments
  app.get("/api/comments/recent", verifyToken, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;

      const recentComments = await db
        .select({
          id: comments.id,
          content: comments.content,
          createdAt: comments.createdAt,
          user: {
            id: users.id,
            username: users.username,
            avatarUrl: users.avatarUrl,
          },
          cast: {
            id: casts.id,
            title: casts.title,
          },
        })
        .from(comments)
        .leftJoin(users, eq(comments.userId, users.id))
        .leftJoin(casts, eq(comments.castId, casts.id))
        .orderBy(desc(comments.createdAt))
        .limit(limit);

      res.json(recentComments);
    } catch (error) {
      console.error("Error fetching recent comments:", error);
      res.status(500).json({ error: "Failed to fetch recent comments" });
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
      const cast = await db.select().from(casts).where(eq(casts.id, castId)).limit(1);
      if (cast.length === 0) {
        return res.status(404).json({ error: "Cast not found" });
      }

      const newComment = await db
        .insert(comments)
        .values({
          content: content.trim(),
          userId: req.user.id,
          castId: parseInt(castId),
        })
        .returning();

      // Fetch the complete comment with user information
      const completeComment = await db
        .select({
          id: comments.id,
          content: comments.content,
          createdAt: comments.createdAt,
          updatedAt: comments.updatedAt,
          user: {
            id: users.id,
            username: users.username,
            avatarUrl: users.avatarUrl,
          },
          cast: {
            id: casts.id,
            title: casts.title,
          },
        })
        .from(comments)
        .leftJoin(users, eq(comments.userId, users.id))
        .leftJoin(casts, eq(comments.castId, casts.id))
        .where(eq(comments.id, newComment[0].id))
        .limit(1);

      res.status(201).json(completeComment[0]);
    } catch (error) {
      console.error("Error creating comment:", error);
      res.status(500).json({ error: "Failed to create comment" });
    }
  });

  // GET /api/casts/:castId/comments - Get comments for a specific cast
  app.get("/api/casts/:castId/comments", verifyToken, async (req, res) => {
    try {
      const { castId } = req.params;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = (page - 1) * limit;

      const castComments = await db
        .select({
          id: comments.id,
          content: comments.content,
          createdAt: comments.createdAt,
          updatedAt: comments.updatedAt,
          user: {
            id: users.id,
            username: users.username,
            avatarUrl: users.avatarUrl,
          },
        })
        .from(comments)
        .leftJoin(users, eq(comments.userId, users.id))
        .where(eq(comments.castId, parseInt(castId)))
        .orderBy(desc(comments.createdAt))
        .limit(limit)
        .offset(offset);

      res.json(castComments);
    } catch (error) {
      console.error("Error fetching cast comments:", error);
      res.status(500).json({ error: "Failed to fetch cast comments" });
    }
  });

  // DELETE /api/comments/:commentId - Delete a comment (only by author or admin)
  app.delete("/api/comments/:commentId", verifyToken, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const { commentId } = req.params;

      // Check if comment exists and get its author
      const comment = await db
        .select()
        .from(comments)
        .where(eq(comments.id, parseInt(commentId)))
        .limit(1);

      if (comment.length === 0) {
        return res.status(404).json({ error: "Comment not found" });
      }

      // Check if user is the author or admin
      if (comment[0].userId !== req.user.id && !req.user.isAdmin) {
        return res.status(403).json({ error: "Not authorized to delete this comment" });
      }

      await db.delete(comments).where(eq(comments.id, parseInt(commentId)));

      res.json({ message: "Comment deleted successfully" });
    } catch (error) {
      console.error("Error deleting comment:", error);
      res.status(500).json({ error: "Failed to delete comment" });
    }
  });
}