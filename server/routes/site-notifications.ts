import express from "express";
import { db } from "@db";
import { and, desc, eq, gt, sql } from "drizzle-orm";
import { 
  siteNotifications, 
  userDismissedNotifications, 
  users 
} from "@db/schema";
import { add } from "date-fns";
import { checkPermission } from "../middleware/check-permission";

const router = express.Router();

// List active site notifications (visible to all users)
router.get("/api/site-notifications", async (req, res) => {
  try {
    const now = new Date();
    
    // Get all active notifications that have not expired
    const activeNotifications = await db.query.siteNotifications.findMany({
      where: and(
        eq(siteNotifications.active, true),
        gt(siteNotifications.endDate, now)
      ),
      orderBy: [desc(siteNotifications.priority), desc(siteNotifications.createdAt)],
    });

    // If user is authenticated, filter out notifications they've dismissed
    if (req.user?.id && req.user.id !== -1) {
      const dismissedIds = await db
        .select({ notificationId: userDismissedNotifications.notificationId })
        .from(userDismissedNotifications)
        .where(eq(userDismissedNotifications.userId, req.user.id));

      const dismissedIdSet = new Set(dismissedIds.map(d => d.notificationId));

      // Return only notifications that haven't been dismissed by the user
      const userNotifications = activeNotifications.filter(
        notification => !dismissedIdSet.has(notification.id)
      );

      return res.json(userNotifications);
    }

    // For guests, show all active notifications
    return res.json(activeNotifications);
  } catch (error) {
    console.error("Error fetching site notifications:", error);
    return res.status(500).json({ error: "Failed to fetch site notifications" });
  }
});

// Dismiss a notification (for logged-in users)
router.post("/api/site-notifications/:id/dismiss", async (req, res) => {
  try {
    if (!req.user?.id || req.user.id === -1) {
      return res.status(401).json({ error: "You must be logged in to dismiss notifications" });
    }

    const notificationId = parseInt(req.params.id);
    
    if (isNaN(notificationId)) {
      return res.status(400).json({ error: "Invalid notification ID" });
    }

    // Check if notification exists
    const notification = await db.query.siteNotifications.findFirst({
      where: eq(siteNotifications.id, notificationId),
    });

    if (!notification) {
      return res.status(404).json({ error: "Notification not found" });
    }

    // Check if already dismissed
    const existing = await db.query.userDismissedNotifications.findFirst({
      where: and(
        eq(userDismissedNotifications.userId, req.user.id),
        eq(userDismissedNotifications.notificationId, notificationId)
      ),
    });

    if (existing) {
      return res.json({ message: "Notification already dismissed" });
    }

    // Record the dismissal
    await db.insert(userDismissedNotifications).values({
      userId: req.user.id,
      notificationId: notificationId,
      dismissedAt: new Date(),
    });

    return res.json({ message: "Notification dismissed successfully" });
  } catch (error) {
    console.error("Error dismissing notification:", error);
    return res.status(500).json({ error: "Failed to dismiss notification" });
  }
});

// ADMIN ROUTES

// Get all site notifications (for admin)
router.get("/api/admin/site-notifications", checkPermission("feature", "manage-site-settings"), async (req, res) => {
  try {
    const notifications = await db.query.siteNotifications.findMany({
      orderBy: [desc(siteNotifications.createdAt)],
    });
    
    return res.json(notifications);
  } catch (error) {
    console.error("Error fetching admin site notifications:", error);
    return res.status(500).json({ error: "Failed to fetch site notifications" });
  }
});

// Create a new site notification
router.post("/api/admin/site-notifications", checkPermission("feature", "manage-site-settings"), async (req, res) => {
  try {
    const { message, bgColor, priority, expiresIn } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    // Validate expiresIn is one of the allowed values (6, 12, 24, 48, 72 hours)
    const allowedExpirations = [6, 12, 24, 48, 72];
    const validExpiresIn = expiresIn && allowedExpirations.includes(Number(expiresIn))
      ? Number(expiresIn)
      : 24; // Default to 24 hours
    
    // Calculate end date based on expiresIn
    const endDate = add(new Date(), { hours: validExpiresIn });

    const newNotification = await db.insert(siteNotifications).values({
      message,
      bgColor: bgColor || "#FFF9C4", // Default light yellow if not specified
      priority: priority || 0,
      active: true,
      startDate: new Date(),
      endDate,
      expiresIn: validExpiresIn,
    }).returning();
    
    return res.status(201).json(newNotification[0]);
  } catch (error) {
    console.error("Error creating site notification:", error);
    return res.status(500).json({ error: "Failed to create site notification" });
  }
});

// Update a site notification
router.put("/api/admin/site-notifications/:id", checkPermission("feature", "manage-site-settings"), async (req, res) => {
  try {
    const notificationId = parseInt(req.params.id);
    
    if (isNaN(notificationId)) {
      return res.status(400).json({ error: "Invalid notification ID" });
    }

    const { message, bgColor, priority, active, expiresIn } = req.body;
    
    // Validate expiresIn is one of the allowed values (6, 12, 24, 48, 72 hours)
    let endDate = undefined;
    if (expiresIn) {
      const allowedExpirations = [6, 12, 24, 48, 72];
      const validExpiresIn = allowedExpirations.includes(Number(expiresIn))
        ? Number(expiresIn)
        : 24;
      
      // Calculate new end date based on expiresIn, starting from now
      endDate = add(new Date(), { hours: validExpiresIn });
    }

    const updates: any = {};
    if (message !== undefined) updates.message = message;
    if (bgColor !== undefined) updates.bgColor = bgColor;
    if (priority !== undefined) updates.priority = priority;
    if (active !== undefined) updates.active = active;
    if (endDate !== undefined) {
      updates.endDate = endDate;
      updates.expiresIn = expiresIn;
    }
    
    const updatedNotification = await db
      .update(siteNotifications)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(siteNotifications.id, notificationId))
      .returning();
    
    if (!updatedNotification.length) {
      return res.status(404).json({ error: "Notification not found" });
    }
    
    return res.json(updatedNotification[0]);
  } catch (error) {
    console.error("Error updating site notification:", error);
    return res.status(500).json({ error: "Failed to update site notification" });
  }
});

// Delete a site notification
router.delete("/api/admin/site-notifications/:id", checkPermission("feature", "manage-site-settings"), async (req, res) => {
  try {
    const notificationId = parseInt(req.params.id);
    
    if (isNaN(notificationId)) {
      return res.status(400).json({ error: "Invalid notification ID" });
    }

    // Delete all user dismissals first
    await db
      .delete(userDismissedNotifications)
      .where(eq(userDismissedNotifications.notificationId, notificationId));
    
    // Then delete the notification
    const deleted = await db
      .delete(siteNotifications)
      .where(eq(siteNotifications.id, notificationId))
      .returning();
    
    if (!deleted.length) {
      return res.status(404).json({ error: "Notification not found" });
    }
    
    return res.json({ message: "Notification successfully deleted" });
  } catch (error) {
    console.error("Error deleting site notification:", error);
    return res.status(500).json({ error: "Failed to delete site notification" });
  }
});

export default router;