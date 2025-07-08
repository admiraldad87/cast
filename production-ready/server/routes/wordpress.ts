import { Router } from "express";
import { wordpressService } from "../services/wordpress-service";
import { z } from "zod";
import { checkPermission } from "../middleware/check-permission";
import { logger } from "../utils/logger";

const router = Router();

// Require admin permission for configuration routes
router.use('/config', checkPermission("feature", "manage-wordpress" as any));

// Get WordPress configuration
router.get('/config', async (req, res) => {
  try {
    const config = await wordpressService.getConfig();
    res.json(config);
  } catch (error) {
    logger.error('Error getting WordPress config:', error);
    res.status(500).json({ error: 'Failed to get WordPress configuration' });
  }
});

// Save WordPress configuration
router.post('/config', async (req, res) => {
  try {
    const configSchema = z.object({
      url: z.string().url("Must be a valid URL").optional().nullable(),
      apiPath: z.string().default("/wp-json/wp/v2"),
      cacheTTL: z.number().int().min(0).max(86400).default(3600),
      enableCaching: z.boolean().default(true),
      featuredImageSize: z.string().default("large"),
      excludedCategories: z.string().optional(),
    });

    const validatedData = configSchema.parse(req.body);
    await wordpressService.saveConfig({
      url: validatedData.url || '',
      apiPath: validatedData.apiPath,
      cacheTTL: validatedData.cacheTTL,
      enableCaching: validatedData.enableCaching,
      featuredImageSize: validatedData.featuredImageSize,
      excludedCategories: validatedData.excludedCategories || '',
    });

    res.status(200).json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors });
    } else {
      logger.error('Error saving WordPress config:', error);
      res.status(500).json({ error: 'Failed to save WordPress configuration' });
    }
  }
});

// Test WordPress connection
router.post('/test-connection', async (req, res) => {
  try {
    const urlSchema = z.object({
      url: z.string().url("Must be a valid URL"),
    });

    const { url } = urlSchema.parse(req.body);
    const result = await wordpressService.testConnection(url);
    res.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ success: false, message: error.errors[0].message });
    } else {
      logger.error('Error testing WordPress connection:', error);
      res.status(500).json({ success: false, message: 'Failed to test connection' });
    }
  }
});

// Clear WordPress cache
router.post('/clear-cache', checkPermission("feature", "manage-wordpress" as any), async (req, res) => {
  try {
    wordpressService.clearCache();
    res.status(200).json({ success: true, message: 'Cache cleared successfully' });
  } catch (error) {
    logger.error('Error clearing WordPress cache:', error);
    res.status(500).json({ error: 'Failed to clear cache' });
  }
});

// Get blog posts
router.get('/posts', async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.perPage as string) || 10;
    const search = req.query.search as string || '';
    const categoryId = req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined;
    const tagId = req.query.tagId ? parseInt(req.query.tagId as string) : undefined;

    const result = await wordpressService.getPosts({
      page,
      perPage,
      search,
      categoryId,
      tagId,
    });

    res.json(result);
  } catch (error) {
    logger.error('Error fetching WordPress posts:', error);
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

// Get single blog post by slug
router.get('/posts/:slug', async (req, res) => {
  try {
    const post = await wordpressService.getPost(req.params.slug);
    
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }
    
    res.json(post);
  } catch (error) {
    logger.error('Error fetching WordPress post:', error);
    res.status(500).json({ error: 'Failed to fetch post' });
  }
});

// Get blog post metadata for SEO
router.get('/posts/:slug/meta', async (req, res) => {
  try {
    const meta = await wordpressService.getPostMeta(req.params.slug);
    
    if (!meta) {
      return res.status(404).json({ error: 'Post metadata not found' });
    }
    
    res.json(meta);
  } catch (error) {
    logger.error('Error fetching WordPress post metadata:', error);
    res.status(500).json({ error: 'Failed to fetch post metadata' });
  }
});

// Get categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await wordpressService.getCategories();
    res.json(categories);
  } catch (error) {
    logger.error('Error fetching WordPress categories:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// Get tags
router.get('/tags', async (req, res) => {
  try {
    const tags = await wordpressService.getTags();
    res.json(tags);
  } catch (error) {
    logger.error('Error fetching WordPress tags:', error);
    res.status(500).json({ error: 'Failed to fetch tags' });
  }
});

// Get pages
router.get('/pages', async (req, res) => {
  try {
    const pages = await wordpressService.getPages();
    res.json(pages);
  } catch (error) {
    logger.error('Error fetching WordPress pages:', error);
    res.status(500).json({ error: 'Failed to fetch pages' });
  }
});

// Get single page by slug
router.get('/pages/:slug', async (req, res) => {
  try {
    const page = await wordpressService.getPage(req.params.slug);
    
    if (!page) {
      return res.status(404).json({ error: 'Page not found' });
    }
    
    res.json(page);
  } catch (error) {
    logger.error('Error fetching WordPress page:', error);
    res.status(500).json({ error: 'Failed to fetch page' });
  }
});

// Get page metadata for SEO
router.get('/pages/:slug/meta', async (req, res) => {
  try {
    const meta = await wordpressService.getPageMeta(req.params.slug);
    
    if (!meta) {
      return res.status(404).json({ error: 'Page metadata not found' });
    }
    
    res.json(meta);
  } catch (error) {
    logger.error('Error fetching WordPress page metadata:', error);
    res.status(500).json({ error: 'Failed to fetch page metadata' });
  }
});

export default router;