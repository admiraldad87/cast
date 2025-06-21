import { Router } from "express";
import { db } from "@db";
import { 
  forumCategories, 
  forumTopics, 
  forumPosts,
  insertForumCategorySchema,
  insertForumTopicSchema,
  insertForumPostSchema,
  users
} from "../../db/schema.js";
import { eq, desc, asc, and, sql } from "drizzle-orm";
import { createSlug } from "../../client/src/utils/url-helpers.js";

const router = Router();

// Get all forum categories
router.get("/categories", async (req, res) => {
  try {
    // First get basic categories
    const categories = await db
      .select({
        id: forumCategories.id,
        name: forumCategories.name,
        description: forumCategories.description,
        slug: forumCategories.slug,
        position: forumCategories.position,
      })
      .from(forumCategories)
      .where(eq(forumCategories.isVisible, true))
      .orderBy(asc(forumCategories.position));

    // Then get topic counts for each category
    const categoriesWithCounts = await Promise.all(
      categories.map(async (category) => {
        const topicCountResult = await db
          .select({ count: sql<number>`count(*)` })
          .from(forumTopics)
          .where(eq(forumTopics.categoryId, category.id));
        
        const count = topicCountResult[0]?.count || 0;

        const [lastTopic] = await db
          .select({ createdAt: forumTopics.createdAt })
          .from(forumTopics)
          .where(eq(forumTopics.categoryId, category.id))
          .orderBy(desc(forumTopics.createdAt))
          .limit(1);

        return {
          ...category,
          topicCount: count,
          lastTopicAt: lastTopic?.createdAt || null,
        };
      })
    );

    res.json(categoriesWithCounts);
  } catch (error) {
    console.error("Error fetching forum categories:", error);
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

// Get topics in a category
router.get("/categories/:categoryId/topics", async (req, res) => {
  try {
    const { categoryId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    const topics = await db
      .select({
        id: forumTopics.id,
        title: forumTopics.title,
        slug: forumTopics.slug,
        content: forumTopics.content,
        isPinned: forumTopics.isPinned,
        isLocked: forumTopics.isLocked,
        viewCount: forumTopics.viewCount,
        replyCount: forumTopics.replyCount,
        createdAt: forumTopics.createdAt,
        lastReplyAt: forumTopics.lastReplyAt,
        user: {
          id: users.id,
          username: users.username,
          avatarUrl: users.avatarUrl,
        },
        lastReplyUser: sql<{id: number, username: string, avatarUrl: string}>`
          json_build_object(
            'id', last_user.id,
            'username', last_user.username,
            'avatarUrl', last_user.avatar_url
          )
        `.as('lastReplyUser'),
      })
      .from(forumTopics)
      .innerJoin(users, eq(forumTopics.userId, users.id))
      .leftJoin(sql`${users} as last_user`, sql`${forumTopics.lastReplyUserId} = last_user.id`)
      .where(eq(forumTopics.categoryId, parseInt(categoryId)))
      .orderBy(desc(forumTopics.isPinned), desc(forumTopics.lastReplyAt))
      .limit(limit)
      .offset(offset);

    res.json(topics);
  } catch (error) {
    console.error("Error fetching forum topics:", error);
    res.status(500).json({ error: "Failed to fetch topics" });
  }
});

// Get a specific topic by slug with posts
router.get("/topic/:slug", async (req, res) => {
  try {
    const { slug } = req.params;

    // Use the same approach as trending topics - simple select queries
    const topic = await db
      .select({
        id: forumTopics.id,
        title: forumTopics.title,
        slug: forumTopics.slug,
        content: forumTopics.content,
        viewCount: forumTopics.viewCount,
        replyCount: forumTopics.replyCount,
        isPinned: forumTopics.isPinned,
        isLocked: forumTopics.isLocked,
        createdAt: forumTopics.createdAt,
        categoryId: forumTopics.categoryId,
        userId: forumTopics.userId,
      })
      .from(forumTopics)
      .where(eq(forumTopics.slug, slug))
      .limit(1);

    if (!topic.length) {
      return res.status(404).json({ error: "Topic not found" });
    }

    const topicData = topic[0];

    // Get category
    const category = await db
      .select({
        id: forumCategories.id,
        name: forumCategories.name,
        slug: forumCategories.slug,
      })
      .from(forumCategories)
      .where(eq(forumCategories.id, topicData.categoryId))
      .limit(1);

    // Get user
    const user = await db
      .select({
        id: users.id,
        username: users.username,
        avatarUrl: users.avatarUrl,
      })
      .from(users)
      .where(eq(users.id, topicData.userId))
      .limit(1);

    // Get posts for this topic
    const posts = await db
      .select({
        id: forumPosts.id,
        content: forumPosts.content,
        createdAt: forumPosts.createdAt,
        authorId: forumPosts.authorId,
      })
      .from(forumPosts)
      .where(eq(forumPosts.topicId, topicData.id))
      .orderBy(asc(forumPosts.createdAt))
      .limit(10);

    // Get authors for posts
    const postAuthors = await db
      .select({
        id: users.id,
        username: users.username,
        avatarUrl: users.avatarUrl,
      })
      .from(users)
      .where(sql`${users.id} = ANY(${posts.map(p => p.authorId)})`);

    const postsWithAuthors = posts.map(post => ({
      ...post,
      author: postAuthors.find(author => author.id === post.authorId) || null
    }));

    // Increment view count
    await db
      .update(forumTopics)
      .set({ viewCount: sql`${forumTopics.viewCount} + 1` })
      .where(eq(forumTopics.id, topicData.id));

    res.json({
      topic: {
        ...topicData,
        category: category[0] || null,
        user: user[0] || null
      },
      posts: postsWithAuthors,
      pagination: {
        page: 1,
        limit: 10,
        hasMore: posts.length === 10,
      },
    });
  } catch (error) {
    console.error("Error fetching forum topic:", error);
    res.status(500).json({ error: "Failed to fetch topic" });
  }
});

// Create a new topic
router.post("/categories/:categoryId/topics", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { categoryId } = req.params;
    const validatedData = insertForumTopicSchema.parse(req.body);
    
    const slug = createSlug(validatedData.title);

    const [newTopic] = await db
      .insert(forumTopics)
      .values({
        ...validatedData,
        categoryId: parseInt(categoryId),
        userId: req.user.id,
        slug,
      })
      .returning();

    res.json(newTopic);
  } catch (error) {
    console.error("Error creating forum topic:", error);
    res.status(500).json({ error: "Failed to create topic" });
  }
});

// Reply to a topic
router.post("/topics/:topicId/posts", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { topicId } = req.params;
    const validatedData = insertForumPostSchema.parse(req.body);

    // Get the next position for this topic
    const [maxPosition] = await db
      .select({ max: sql<number>`coalesce(max(${forumPosts.position}), 0)` })
      .from(forumPosts)
      .where(eq(forumPosts.topicId, parseInt(topicId)));

    const [newPost] = await db
      .insert(forumPosts)
      .values({
        ...validatedData,
        topicId: parseInt(topicId),
        userId: req.user.id,
        position: (maxPosition.max || 0) + 1,
      })
      .returning();

    // Update topic reply count and last reply info
    await db
      .update(forumTopics)
      .set({
        replyCount: sql`${forumTopics.replyCount} + 1`,
        lastReplyAt: new Date(),
        lastReplyUserId: req.user.id,
      })
      .where(eq(forumTopics.id, parseInt(topicId)));

    res.json(newPost);
  } catch (error) {
    console.error("Error creating forum post:", error);
    res.status(500).json({ error: "Failed to create post" });
  }
});

// Create forum category (admin only)
router.post("/categories", async (req, res) => {
  try {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }

    const validatedData = insertForumCategorySchema.parse(req.body);
    const slug = createSlug(validatedData.name);

    const [newCategory] = await db
      .insert(forumCategories)
      .values({
        ...validatedData,
        slug,
      })
      .returning();

    res.json(newCategory);
  } catch (error) {
    console.error("Error creating forum category:", error);
    res.status(500).json({ error: "Failed to create category" });
  }
});

// Get trending topics (most active in last 7 days)
router.get("/trending", async (req, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const trendingTopics = await db
      .select({
        id: forumTopics.id,
        title: forumTopics.title,
        slug: forumTopics.slug,
        viewCount: forumTopics.viewCount,
        replyCount: forumTopics.replyCount,
        createdAt: forumTopics.createdAt,
        category: {
          id: forumCategories.id,
          name: forumCategories.name,
          slug: forumCategories.slug,
        },
        user: {
          id: users.id,
          username: users.username,
          avatarUrl: users.avatarUrl,
        },
        activity: sql<number>`(${forumTopics.viewCount} + ${forumTopics.replyCount} * 3)`.as('activity'),
      })
      .from(forumTopics)
      .innerJoin(forumCategories, eq(forumTopics.categoryId, forumCategories.id))
      .innerJoin(users, eq(forumTopics.userId, users.id))
      .where(sql`${forumTopics.createdAt} >= ${sevenDaysAgo}`)
      .orderBy(desc(sql`(${forumTopics.viewCount} + ${forumTopics.replyCount} * 3)`))
      .limit(10);

    res.json(trendingTopics);
  } catch (error) {
    console.error("Error fetching trending topics:", error);
    res.status(500).json({ error: "Failed to fetch trending topics" });
  }
});

export { router as forumRouter };