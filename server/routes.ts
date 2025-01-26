import type { Express } from "express";
import { createServer, type Server } from "http";
import { db } from "@db";
import { casts, creators, categories } from "@db/schema";
import { eq } from "drizzle-orm";
import { setupAuth } from "./auth";
import multer from "multer";
import { randomBytes } from "crypto";
import path from "path";
import fs from "fs/promises";
import express from 'express';

// Configure multer for handling file uploads
const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (_req, file, cb) => {
    const uniqueSuffix = randomBytes(16).toString('hex');
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      cb(new Error('Only images are allowed'));
      return;
    }
    cb(null, true);
  }
});

// Ensure uploads directory exists
fs.mkdir('uploads', { recursive: true }).catch(err => {
    if (err.code !== 'EEXIST') {
        console.error("Failed to create uploads directory:", err);
    }
});

async function fetchYouTubeMetadata(videoId: string) {
  const API_KEY = process.env.YOUTUBE_API_KEY;
  const response = await fetch(
    `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${API_KEY}`
  );

  if (!response.ok) throw new Error('Failed to fetch YouTube data');

  const data = await response.json();
  if (!data.items?.[0]) throw new Error('Video not found');

  const snippet = data.items[0].snippet;
  return {
    title: snippet.title,
    description: snippet.description,
    thumbnailUrl: snippet.thumbnails.high?.url || snippet.thumbnails.default?.url,
  };
}

async function fetchTikTokMetadata(videoId: string) {
  try {
    // Fetch the TikTok video page
    const response = await fetch(`https://www.tiktok.com/embed/${videoId}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (!response.ok) throw new Error('Failed to fetch TikTok page');

    const html = await response.text();

    // Extract metadata using regex patterns
    const titleMatch = html.match(/<meta property="og:title" content="([^"]+)"/);
    const descriptionMatch = html.match(/<meta property="og:description" content="([^"]+)"/);
    const imageMatch = html.match(/<meta property="og:image" content="([^"]+)"/);

    if (!titleMatch && !descriptionMatch && !imageMatch) {
      throw new Error('Failed to extract TikTok metadata');
    }

    return {
      title: titleMatch?.[1] || 'TikTok Video',
      description: descriptionMatch?.[1] || '',
      thumbnailUrl: imageMatch?.[1] || `https://www.tiktok.com/api/img/?itemId=${videoId}`,
    };
  } catch (error) {
    console.error('Error fetching TikTok metadata:', error);
    // Fallback to basic metadata if scraping fails
    return {
      title: 'TikTok Video',
      description: 'Video from TikTok',
      thumbnailUrl: `https://www.tiktok.com/api/img/?itemId=${videoId}`,
    };
  }
}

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

  app.get("/api/video-metadata", async (req, res) => {
    try {
      const { platform, id } = req.query;

      if (!platform || !id) {
        return res.status(400).send("Missing platform or video ID");
      }

      let metadata;
      switch (platform) {
        case 'youtube':
          metadata = await fetchYouTubeMetadata(id as string);
          break;
        case 'tiktok':
          metadata = await fetchTikTokMetadata(id as string);
          break;
        default:
          return res.status(400).send("Unsupported platform");
      }

      res.json(metadata);
    } catch (error: any) {
      console.error('Error fetching video metadata:', error);
      res.status(500).send(error.message);
    }
  });

  app.post("/api/upload-thumbnail", upload.single('thumbnail'), (req, res) => {
    if (!req.file) {
      return res.status(400).send("No file uploaded");
    }

    // Return the URL that can be used to access the file
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ url: fileUrl });
  });

  app.use('/uploads', express.static('uploads'));

  const httpServer = createServer(app);
  return httpServer;
}