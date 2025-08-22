import type { Express } from "express";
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

export function registerTripRoutes(app: Express) {
  // Middleware to verify authentication
  const requireAuth = async (req: any, res: any, next: any) => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies.auth_token;
      if (!token) {
        return res.status(401).json({ error: "Authentication required" });
      }
      
      const decoded = verifyToken(token);
      req.user = decoded;
      next();
    } catch (error) {
      console.error("Auth error:", error);
      return res.status(401).json({ error: "Invalid token" });
    }
  };

  // Get all public trips with pagination
  app.get("/api/trips", async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = (page - 1) * limit;
      const isPublic = req.query.public !== "false";
      
      const trips = await storage.getAllTrips(limit, offset, isPublic);
      
      // Get additional data for each trip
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
  app.get("/api/trips/my", requireAuth, async (req: any, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = (page - 1) * limit;
      
      const trips = await storage.getTripsByUser(req.user.userId, limit, offset);
      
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
      
      if (token && !canAccess) {
        try {
          const decoded = verifyToken(token);
          canAccess = decoded.userId === trip.userId;
        } catch (error) {
          // Token invalid, but trip might still be public
        }
      }
      
      if (!canAccess) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      // Increment view count if public trip
      if (trip.isPublic) {
        await storage.updateTrip(tripId, { viewCount: (trip.viewCount || 0) + 1 });
      }
      
      res.json({
        trip,
        waypoints,
        catches,
        statistics,
        comments
      });
    } catch (error) {
      console.error("Error fetching trip details:", error);
      res.status(500).json({ error: "Failed to fetch trip details" });
    }
  });

  // Create new trip
  app.post("/api/trips", requireAuth, async (req: any, res) => {
    try {
      const tripData = insertTripSchema.parse({
        ...req.body,
        userId: req.user.userId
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
  app.put("/api/trips/:id", requireAuth, async (req: any, res) => {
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
      
      res.json(updatedTrip);
    } catch (error) {
      console.error("Error updating trip:", error);
      res.status(500).json({ error: "Failed to update trip" });
    }
  });

  // Delete trip
  app.delete("/api/trips/:id", requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.id);
      const success = await storage.deleteTrip(tripId, req.user.userId);
      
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

  app.post("/api/trips/:tripId/waypoints", requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      
      // Verify trip ownership
      const trip = await storage.getTrip(tripId);
      if (!trip || trip.userId !== req.user.userId) {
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

  app.put("/api/trips/:tripId/waypoints/:waypointId", requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      const waypointId = parseInt(req.params.waypointId);
      
      // Verify trip ownership
      const trip = await storage.getTrip(tripId);
      if (!trip || trip.userId !== req.user.userId) {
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

  app.delete("/api/trips/:tripId/waypoints/:waypointId", requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      const waypointId = parseInt(req.params.waypointId);
      
      // Verify trip ownership
      const trip = await storage.getTrip(tripId);
      if (!trip || trip.userId !== req.user.userId) {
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

  app.post("/api/trips/:tripId/catches", requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      
      // Verify trip ownership
      const trip = await storage.getTrip(tripId);
      if (!trip || trip.userId !== req.user.userId) {
        return res.status(403).json({ error: "Access denied" });
      }
      
      const catchData = insertTripCatchSchema.parse({
        ...req.body,
        tripId
      });
      
      const tripCatch = await storage.createTripCatch(catchData);
      res.status(201).json(tripCatch);
    } catch (error) {
      console.error("Error creating catch:", error);
      res.status(500).json({ error: "Failed to create catch" });
    }
  });

  app.put("/api/trips/:tripId/catches/:catchId", requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      const catchId = parseInt(req.params.catchId);
      
      // Verify trip ownership
      const trip = await storage.getTrip(tripId);
      if (!trip || trip.userId !== req.user.userId) {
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

  app.delete("/api/trips/:tripId/catches/:catchId", requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      const catchId = parseInt(req.params.catchId);
      
      // Verify trip ownership
      const trip = await storage.getTrip(tripId);
      if (!trip || trip.userId !== req.user.userId) {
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
  app.post("/api/trips/:id/like", requireAuth, async (req: any, res) => {
    try {
      const tripId = parseInt(req.params.id);
      const result = await storage.toggleTripLike(tripId, req.user.userId);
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

  app.post("/api/trips/:id/comments", requireAuth, async (req: any, res) => {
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
}