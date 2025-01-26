import type { Express } from "express";
import { createServer, type Server } from "http";
import { db } from "@db";
import { casts, creators, categories } from "@db/schema";
import { eq } from "drizzle-orm";
import { setupAuth } from "./auth";

export function registerRoutes(app: Express): Server {
  setupAuth(app);

  app.get("/api/categories", async (_req, res) => {
    const allCategories = await db.query.categories.findMany({
      orderBy: (categories, { asc }) => [asc(categories.name)],
    });
    res.json(allCategories);
  });

  app.get("/api/casts", async (_req, res) => {
    const allCasts = await db.query.casts.findMany({
      with: {
        creator: true,
        category: true,
      },
      orderBy: (casts, { desc }) => [desc(casts.createdAt)],
    });
    res.json(allCasts);
  });

  app.post("/api/casts", async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    const cast = await db
      .insert(casts)
      .values({
        ...req.body,
        userId: req.user.id,
      })
      .returning();

    res.json(cast[0]);
  });

  app.post("/api/casts/:id/like", async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    const [cast] = await db
      .select()
      .from(casts)
      .where(eq(casts.id, parseInt(req.params.id)))
      .limit(1);

    if (!cast) {
      return res.status(404).send("Cast not found");
    }

    const [updatedCast] = await db
      .update(casts)
      .set({ likes: (cast.likes || 0) + 1 })
      .where(eq(casts.id, cast.id))
      .returning();

    res.json(updatedCast);
  });

  app.get("/api/creators/top", async (_req, res) => {
    const topCreators = await db.query.creators.findMany({
      orderBy: (creators, { desc }) => [desc(creators.createdAt)],
      limit: 5,
    });
    res.json(topCreators);
  });

  app.get("/api/creators/:id", async (req, res) => {
    const [creator] = await db
      .select()
      .from(creators)
      .where(eq(creators.id, parseInt(req.params.id)))
      .limit(1);

    if (!creator) {
      return res.status(404).send("Creator not found");
    }

    res.json(creator);
  });

  app.get("/api/creators/:id/casts", async (req, res) => {
    const creatorCasts = await db.query.casts.findMany({
      where: eq(casts.creatorId, parseInt(req.params.id)),
      with: {
        creator: true,
      },
      orderBy: (casts, { desc }) => [desc(casts.createdAt)],
    });
    res.json(creatorCasts);
  });

  const httpServer = createServer(app);
  return httpServer;
}