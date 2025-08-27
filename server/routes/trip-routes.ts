import type { Express } from "express";
import multer from "multer";
import { storage } from "../storage";
import { 
  insertTripSchema, 
  insertTripWaypointSchema, 
  insertTripCatchSchema, 
  insertTripCommentSchema,
  type Trip,
  type TripWaypoint,
  type TripCatch,
  type TripStatistics,
  type TripComment
} from "@shared/schema";
import { verifyToken } from "../jwt-auth";
import { ObjectStorageService, ObjectNotFoundError } from "../objectStorage";
import { AchievementService } from "../services/achievement-service";
import { notificationService } from "../services/notification-service";

export function registerTripRoutes(app: Express) {
  // Initialize achievement service
  const achievementService = new AchievementService();
  
  // Use the same authentication system as the rest of the app
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    next();
  };

  // Privacy helper function
  const canViewPrivateData = (privacy: string, tripOwnerId: number, viewerUserId?: number, isFriend?: boolean): boolean => {
    if (privacy === 'public') return true;
    if (!viewerUserId) return false;
    if (tripOwnerId === viewerUserId) return true; // Owner can always see their own data
    if (privacy === 'friends' && isFriend) return true;
    return false;
  };

  // Filter trip data based on privacy settings
  const filterTripData = (trip: any, viewerUserId?: number, isFriend?: boolean) => {
    const filtered = { ...trip };
    
    // Filter route/waypoint data
    if (!canViewPrivateData(trip.routePrivacy, trip.userId, viewerUserId, isFriend)) {
      delete filtered.waypoints;
      filtered.waypointCount = 0;
    }
    
    // Filter catch data
    if (!canViewPrivateData(trip.catchPrivacy, trip.userId, viewerUserId, isFriend)) {
      delete filtered.catches;
      filtered.catchCount = 0;
    }
    
    // Filter location data (specific coordinates)
    if (!canViewPrivateData(trip.locationPrivacy, trip.userId, viewerUserId, isFriend)) {
      // Remove specific coordinates but keep general area info
      if (filtered.waypoints) {
        filtered.waypoints = filtered.waypoints.map((wp: any) => ({
          ...wp,
          latitude: null,
          longitude: null
        }));
      }
    }
    
    // Filter detailed trip information
    if (!canViewPrivateData(trip.detailsPrivacy, trip.userId, viewerUserId, isFriend)) {
      delete filtered.equipment;
      delete filtered.notes;
      filtered.description = filtered.description ? 'Private trip details' : null;
    }
    
    return filtered;
  };

  // Get all public trips with pagination
  app.get("/api/trips", async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = (page - 1) * limit;
      const isPublic = req.query.public !== "false";
      const viewerUserId = req.user?.id;
      
      const trips = await storage.getAllTrips(limit, offset, isPublic);
      
      // Get additional data for each trip and apply privacy filtering
      const tripsWithStats = await Promise.all(
        trips.map(async (trip) => {
          const [statistics, waypoints, catches] = await Promise.all([
            storage.getTripStatistics(trip.id),
            storage.getTripWaypoints(trip.id),
            storage.getTripCatches(trip.id)
          ]);
          
          const tripWithData = {
            ...trip,
            statistics,
            waypoints,
            catches,
            waypointCount: waypoints.length,
            catchCount: catches.length
          };
          
          // TODO: Check if viewer is friend of trip owner
          const isFriend = false; // Implement friendship check when available
          
          return filterTripData(tripWithData, viewerUserId, isFriend);
        })
      );
      
      res.json({
        trips: tripsWithStats,
        pagination: {
          page,
          limit,
          hasMore: trips.length === limit
        }
      });
    } catch (error) {
      console.error("Error fetching trips:", error);
      res.status(500).json({ error: "Failed to fetch trips" });
    }
  });

  // Get trips by user
  app.get("/api/trips/user/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = (page - 1) * limit;
      
      const trips = await storage.getTripsByUser(userId, limit, offset);
      
      const tripsWithStats = await Promise.all(
        trips.map(async (trip) => {
          const [statistics, waypoints, catches] = await Promise.all([
            storage.getTripStatistics(trip.id),
            storage.getTripWaypoints(trip.id),
            storage.getTripCatches(trip.id)
          ]);
          
          return {
            ...trip,
            statistics,
            waypointCount: waypoints.length,
            catchCount: catches.length
          };
        })
      );
      
      res.json({
        trips: tripsWithStats,
        pagination: {
          page,
          limit,
          hasMore: trips.length === limit
        }
      });
    } catch (error) {
      console.error("Error fetching user trips:", error);
      res.status(500).json({ error: "Failed to fetch user trips" });
    }
  });

  // Get my trips (authenticated user)
  app.get("/api/trips/my", verifyToken, requireAuth, async (req: any, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = (page - 1) * limit;
      
      const trips = await storage.getTripsByUser(req.user.id, limit, offset);
      
      const tripsWithStats = await Promise.all(
        trips.map(async (trip) => {
          const [statistics, waypoints, catches] = await Promise.all([
            storage.getTripStatistics(trip.id),
            storage.getTripWaypoints(trip.id),
            storage.getTripCatches(trip.id)
          ]);
          
          return {
            ...trip,
            statistics,
            waypointCount: waypoints.length,
            catchCount: catches.length
          };
        })
      );
      
      res.json({
        trips: tripsWithStats,
        pagination: {
          page,
          limit,
          hasMore: trips.length === limit
        }
      });
    } catch (error) {
      console.error("Error fetching my trips:", error);
      res.status(500).json({ error: "Failed to fetch trips" });
    }
  });

  // Get trip by ID with full details
  app.get("/api/trips/:id", async (req, res) => {
    try {
      const tripId = parseInt(req.params.id);
      
      const [trip, waypoints, catches, statistics, comments] = await Promise.all([
        storage.getTrip(tripId),
        storage.getTripWaypoints(tripId),
        storage.getTripCatches(tripId),
        storage.getTripStatistics(tripId),
        storage.getTripComments(tripId)
      ]);
      
      if (!trip) {
        return res.status(404).json({ error: "Trip not found" });
      }
      
      // Check if trip is public or user owns it
      const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies.auth_token;
      let canAccess = trip.isPublic;
      let viewerUserId = null;
      
      if (token && !canAccess) {
        try {
          const decoded = verifyToken(token, process.env.JWT_SECRET!, process.env.JWT_REFRESH_SECRET!);
          viewerUserId = decoded.userId;
          canAccess = decoded.userId === trip.userId;
        } catch (error) {
          // Token invalid, but trip might still be public
        }
      }
      
      if (!canAccess) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      // Increment view count if public trip and not the owner viewing
      if (trip.isPublic && viewerUserId !== trip.userId) {
        // Update view count separately if the field exists
        try {
          await storage.incrementTripViewCount(tripId);
        } catch (error) {
          console.log('Note: View count increment not available yet');
        }
      }
      
      const tripWithData = {
        ...trip,
        waypoints,
        catches,
        statistics,
        comments
      };
      
      // TODO: Check if viewer is friend of trip owner
      const isFriend = false; // Implement friendship check when available
      
      const filteredTrip = filterTripData(tripWithData, viewerUserId, isFriend);
      
      res.json({
        trip: filteredTrip.trip || filteredTrip,
        waypoints: filteredTrip.waypoints || [],
        catches: filteredTrip.catches || [],
        statistics: filteredTrip.statistics,
        comments: filteredTrip.comments || []
      });
    } catch (error) {
      console.error("Error fetching trip details:", error);
      res.status(500).json({ error: "Failed to fetch trip details" });
    }
  });

  // Create new trip
  app.post("/api/trips", verifyToken, requireAuth, async (req: any, res) => {
    try {
      const tripData = insertTripSchema.parse({
        ...req.body,
        userId: req.user.id,
      });
      
      const trip = await storage.createTrip(tripData);
      res.status(201).json(trip);
    } catch (error) {
      console.error("Error creating trip:", error);
      if (error instanceof Error && error.message.includes('validation')) {
        res.status(400).json({ error: "Invalid trip data", details: error.message });
      } else {
        res.status(500).json({ error: "Failed to create trip" });
      }
    }
  });

  // Update trip
  app.put("/api/trips/:id", verifyToken, requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.id);
      
      // Verify ownership
      const existingTrip = await storage.getTrip(tripId);
      if (!existingTrip) {
        return res.status(404).json({ error: "Trip not found" });
      }
      
      if (existingTrip.userId !== req.user.userId) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const updateData = insertTripSchema.partial().parse(req.body);
      const updatedTrip = await storage.updateTrip(tripId, updateData);
      
      if (!updatedTrip) {
        return res.status(404).json({ error: "Trip not found" });
      }

      // Check for achievements if trip was just completed
      if (updateData.status === 'completed' && existingTrip.status !== 'completed') {
        try {
          const newAchievements = await achievementService.checkTripAchievements(tripId, req.user.userId);
          
          // Send completion notification if achievements were earned
          if (newAchievements.length > 0) {
            await notificationService.sendTripCompletionNotification(
              req.user.userId, 
              tripId, 
              newAchievements
            );
          }

          // Return achievements in response
          res.json({ 
            trip: updatedTrip,
            newAchievements
          });
        } catch (error) {
          console.error('Error checking achievements:', error);
          // Still return the updated trip even if achievement checking fails
          res.json(updatedTrip);
        }
      } else {
        res.json(updatedTrip);
      }
    } catch (error) {
      console.error("Error updating trip:", error);
      res.status(500).json({ error: "Failed to update trip" });
    }
  });

  // Get user achievements
  app.get("/api/users/:userId/achievements", verifyToken, async (req: any, res) => {
    try {
      const userId = parseInt(req.params.userId);
      
      // Users can only view their own achievements for now
      if (req.user.userId !== userId) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const achievements = await achievementService.getAchievementsWithProgress(userId);
      res.json({ achievements });
    } catch (error) {
      console.error("Error fetching user achievements:", error);
      res.status(500).json({ error: "Failed to fetch achievements" });
    }
  });

  // Initialize trip achievements (admin only)
  app.post("/api/admin/achievements/initialize", verifyToken, async (req: any, res) => {
    try {
      // Check if user is admin (you'll need to implement this check based on your user schema)
      // For now, allowing all authenticated users for testing
      await achievementService.initializeDefaultAchievements();
      res.json({ message: "Trip achievements initialized successfully" });
    } catch (error) {
      console.error("Error initializing achievements:", error);
      res.status(500).json({ error: "Failed to initialize achievements" });
    }
  });

  // Delete trip
  app.delete("/api/trips/:id", verifyToken, requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.id);
      const success = await storage.deleteTrip(tripId, req.user.id);
      
      if (!success) {
        return res.status(404).json({ error: "Trip not found or access denied" });
      }
      
      res.json({ message: "Trip deleted successfully" });
    } catch (error) {
      console.error("Error deleting trip:", error);
      res.status(500).json({ error: "Failed to delete trip" });
    }
  });

  // Waypoint routes
  app.get("/api/trips/:tripId/waypoints", async (req, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      const waypoints = await storage.getTripWaypoints(tripId);
      res.json(waypoints);
    } catch (error) {
      console.error("Error fetching waypoints:", error);
      res.status(500).json({ error: "Failed to fetch waypoints" });
    }
  });

  app.post("/api/trips/:tripId/waypoints", verifyToken, requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      
      // Verify trip ownership
      const trip = await storage.getTrip(tripId);
      if (!trip) {
        return res.status(404).json({ error: "Trip not found" });
      }
      if (trip.userId !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const waypointData = insertTripWaypointSchema.parse({
        ...req.body,
        tripId
      });
      
      const waypoint = await storage.createTripWaypoint(waypointData);
      res.status(201).json(waypoint);
    } catch (error) {
      console.error("Error creating waypoint:", error);
      res.status(500).json({ error: "Failed to create waypoint" });
    }
  });

  app.put("/api/trips/:tripId/waypoints/:waypointId", verifyToken, requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      const waypointId = parseInt(req.params.waypointId);
      
      // Verify trip ownership
      const trip = await storage.getTrip(tripId);
      if (!trip || trip.userId !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const updateData = insertTripWaypointSchema.partial().parse(req.body);
      const updatedWaypoint = await storage.updateTripWaypoint(waypointId, updateData);
      
      if (!updatedWaypoint) {
        return res.status(404).json({ error: "Waypoint not found" });
      }
      
      res.json(updatedWaypoint);
    } catch (error) {
      console.error("Error updating waypoint:", error);
      res.status(500).json({ error: "Failed to update waypoint" });
    }
  });

  app.delete("/api/trips/:tripId/waypoints/:waypointId", verifyToken, requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      const waypointId = parseInt(req.params.waypointId);
      
      // Verify trip ownership
      const trip = await storage.getTrip(tripId);
      if (!trip || trip.userId !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const success = await storage.deleteTripWaypoint(waypointId);
      
      if (!success) {
        return res.status(404).json({ error: "Waypoint not found" });
      }
      
      res.json({ message: "Waypoint deleted successfully" });
    } catch (error) {
      console.error("Error deleting waypoint:", error);
      res.status(500).json({ error: "Failed to delete waypoint" });
    }
  });

  // Catch routes
  app.get("/api/trips/:tripId/catches", async (req, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      const catches = await storage.getTripCatches(tripId);
      res.json(catches);
    } catch (error) {
      console.error("Error fetching catches:", error);
      res.status(500).json({ error: "Failed to fetch catches" });
    }
  });

  app.post("/api/trips/:id/catches", verifyToken, requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.id);
      
      // Debug authentication
      console.log('Catch creation debug:', {
        tripId,
        hasUser: !!req.user,
        userDetails: req.user ? { id: req.user.id, username: req.user.username } : null,
        isAuthenticated: req.isAuthenticated ? req.isAuthenticated() : false
      });
      
      // Verify trip ownership
      const trip = await storage.getTrip(tripId);
      console.log('Trip ownership check for catch creation:', {
        tripId,
        trip: trip ? { id: trip.id, userId: trip.userId } : null,
        requestUserId: req.user?.id,
        match: trip?.userId === req.user?.id
      });
      
      if (!trip || trip.userId !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const catchData = insertTripCatchSchema.parse({
        ...req.body,
        tripId,
        caughtAt: new Date().toISOString()
      });
      
      const tripCatch = await storage.createTripCatch(catchData);
      res.status(201).json(tripCatch);
    } catch (error) {
      console.error("Error creating catch:", error);
      res.status(500).json({ error: "Failed to create catch" });
    }
  });

  app.put("/api/trips/:tripId/catches/:catchId", verifyToken, requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      const catchId = parseInt(req.params.catchId);
      
      // Verify trip ownership
      const trip = await storage.getTrip(tripId);
      if (!trip || trip.userId !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const updateData = insertTripCatchSchema.partial().parse(req.body);
      const updatedCatch = await storage.updateTripCatch(catchId, updateData);
      
      if (!updatedCatch) {
        return res.status(404).json({ error: "Catch not found" });
      }
      
      res.json(updatedCatch);
    } catch (error) {
      console.error("Error updating catch:", error);
      res.status(500).json({ error: "Failed to update catch" });
    }
  });

  // Update trip catch
  app.put("/api/trips/:tripId/catches/:catchId", verifyToken, requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      const catchId = parseInt(req.params.catchId);
      const { photoUrls } = req.body;
      
      // Verify trip ownership
      const trip = await storage.getTrip(tripId);
      if (!trip || trip.userId !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      // Update catch photos
      const updatedCatch = await storage.updateTripCatch(catchId, { photoUrls });
      
      if (!updatedCatch) {
        return res.status(404).json({ error: "Catch not found" });
      }
      
      res.json({ message: "Catch photos updated successfully" });
    } catch (error) {
      console.error("Error updating trip catch:", error);
      res.status(500).json({ error: "Failed to update trip catch" });
    }
  });

  app.delete("/api/trips/:tripId/catches/:catchId", verifyToken, requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      const catchId = parseInt(req.params.catchId);
      
      // Verify trip ownership
      const trip = await storage.getTrip(tripId);
      if (!trip || trip.userId !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const success = await storage.deleteTripCatch(catchId);
      
      if (!success) {
        return res.status(404).json({ error: "Catch not found" });
      }
      
      res.json({ message: "Catch deleted successfully" });
    } catch (error) {
      console.error("Error deleting catch:", error);
      res.status(500).json({ error: "Failed to delete catch" });
    }
  });

  // Like/Unlike trip
  app.post("/api/trips/:id/like", verifyToken, requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.id);
      const result = await storage.toggleTripLike(tripId, req.user.id);
      res.json(result);
    } catch (error) {
      console.error("Error toggling trip like:", error);
      res.status(500).json({ error: "Failed to toggle like" });
    }
  });

  // Comments
  app.get("/api/trips/:id/comments", async (req, res) => {
    try {
      const tripId = parseInt(req.params.id);
      const comments = await storage.getTripComments(tripId);
      res.json(comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ error: "Failed to fetch comments" });
    }
  });

  app.post("/api/trips/:id/comments", verifyToken, requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.id);
      
      const commentData = insertTripCommentSchema.parse({
        ...req.body,
        tripId,
        userId: req.user.userId
      });
      
      const comment = await storage.createTripComment(commentData);
      res.status(201).json(comment);
    } catch (error) {
      console.error("Error creating comment:", error);
      res.status(500).json({ error: "Failed to create comment" });
    }
  });

  // Trip statistics
  app.get("/api/trips/:id/statistics", async (req, res) => {
    try {
      const tripId = parseInt(req.params.id);
      const statistics = await storage.getTripStatistics(tripId);
      
      if (!statistics) {
        return res.status(404).json({ error: "Statistics not found" });
      }
      
      res.json(statistics);
    } catch (error) {
      console.error("Error fetching trip statistics:", error);
      res.status(500).json({ error: "Failed to fetch statistics" });
    }
  });

  // Object storage setup
  const objectStorageService = new ObjectStorageService();
  const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB
  });

  // Get upload URL for catch photos
  app.post("/api/objects/upload", verifyToken, async (req, res) => {
    try {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error generating upload URL:", error);
      res.status(500).json({ error: "Failed to generate upload URL" });
    }
  });

  // Upload catch photos (direct file upload)
  app.post("/api/objects/upload-file", verifyToken, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file provided" });
      }

      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      
      // Upload file to object storage
      const uploadResponse = await fetch(uploadURL, {
        method: 'PUT',
        body: req.file.buffer,
        headers: {
          'Content-Type': req.file.mimetype,
        },
      });

      if (!uploadResponse.ok) {
        throw new Error('Failed to upload to object storage');
      }

      // Get the public URL by removing query parameters
      const publicUrl = uploadURL.split('?')[0];
      
      res.json({ url: publicUrl });
    } catch (error) {
      console.error("Error uploading file:", error);
      res.status(500).json({ error: "Failed to upload file" });
    }
  });

  // Serve uploaded objects
  app.get("/objects/:objectPath(*)", async (req, res) => {
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error accessing object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.status(404).json({ error: "File not found" });
      }
      return res.status(500).json({ error: "Internal server error" });
    }
  });
}