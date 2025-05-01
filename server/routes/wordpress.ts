/**
 * WordPress Integration Routes
 * 
 * This module provides routes to fetch content from WordPress and transform
 * it to fit within our application's styling and layout.
 */

import { Router } from 'express';
import { wordpressService, WordPressConfigSchema } from '../services/wordpress-service';
import { logger } from '../utils/logger';
import { db } from '../db';
import { checkPermission } from '../middleware/check-permission';
import { sql } from 'drizzle-orm';
import { z } from 'zod';

const router = Router();

// Middleware to verify WordPress configuration
const verifyWordPressConfig = (req: any, res: any, next: any) => {
  if (!process.env.WORDPRESS_SITE_URL) {
    return res.status(503).json({
      error: 'WordPress integration not configured',
      message: 'WordPress integration is not properly configured. Please set the WORDPRESS_SITE_URL environment variable.'
    });
  }
  next();
};

// Initialize WordPress service if environment variables are available
if (process.env.WORDPRESS_SITE_URL) {
  try {
    wordpressService.configure({
      siteUrl: process.env.WORDPRESS_SITE_URL,
      apiPath: process.env.WORDPRESS_API_PATH || '/wp-json/wp/v2',
      cacheDuration: parseInt(process.env.WORDPRESS_CACHE_DURATION || '300', 10)
    });
    
    logger.info(`WordPress integration configured with site: ${process.env.WORDPRESS_SITE_URL}`);
  } catch (error) {
    logger.error('Failed to configure WordPress integration:', error);
  }
}

// Validation schemas
const PostQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  perPage: z.coerce.number().min(1).max(100).default(10),
  search: z.string().optional(),
  categories: z.string().optional().transform(s => s ? s.split(',').map(Number) : []),
  tags: z.string().optional().transform(s => s ? s.split(',').map(Number) : []),
});

/**
 * GET /api/wordpress/posts
 * Fetch list of posts from WordPress with pagination
 */
router.get('/posts', verifyWordPressConfig, async (req, res) => {
  try {
    const query = PostQuerySchema.parse(req.query);
    
    const posts = await wordpressService.getPosts({
      page: query.page,
      perPage: query.perPage,
      search: query.search,
      categories: query.categories,
      tags: query.tags,
      embed: true
    });
    
    // Transform posts to fit our app's format
    const transformedPosts = posts.map(post => ({
      id: post.id,
      title: post.title.rendered,
      slug: post.slug,
      date: post.date,
      modified: post.modified,
      content: wordpressService.sanitizeContent(post.content.rendered),
      excerpt: post.excerpt.rendered,
      featuredImage: wordpressService.extractFeaturedImage(post),
      author: post._embedded?.author?.[0] ? {
        id: post._embedded.author[0].id,
        name: post._embedded.author[0].name,
        avatar: post._embedded.author[0].avatar_urls?.['96'] || null
      } : null,
      categories: post.categories,
      tags: post.tags
    }));
    
    res.json({
      posts: transformedPosts,
      pagination: {
        page: query.page,
        perPage: query.perPage,
        // WordPress adds total posts count and total pages in headers
        totalPosts: parseInt(res.getHeader('X-WP-Total')?.toString() || '0', 10),
        totalPages: parseInt(res.getHeader('X-WP-TotalPages')?.toString() || '0', 10)
      }
    });
  } catch (error) {
    logger.error('Error fetching WordPress posts:', error);
    res.status(500).json({
      error: 'Failed to fetch WordPress posts',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/wordpress/posts/:slug
 * Fetch a single post by slug
 */
router.get('/posts/:slug', verifyWordPressConfig, async (req, res) => {
  try {
    const { slug } = req.params;
    const post = await wordpressService.getPostBySlug(slug);
    
    if (!post) {
      return res.status(404).json({
        error: 'Post not found',
        message: `No post found with slug: ${slug}`
      });
    }
    
    // Transform the post to fit our app's format
    const transformedPost = {
      id: post.id,
      title: post.title.rendered,
      slug: post.slug,
      date: post.date,
      modified: post.modified,
      content: wordpressService.sanitizeContent(post.content.rendered),
      excerpt: post.excerpt.rendered,
      featuredImage: wordpressService.extractFeaturedImage(post),
      author: post._embedded?.author?.[0] ? {
        id: post._embedded.author[0].id,
        name: post._embedded.author[0].name,
        avatar: post._embedded.author[0].avatar_urls?.['96'] || null
      } : null,
      categories: post.categories,
      tags: post.tags
    };
    
    res.json(transformedPost);
  } catch (error) {
    logger.error(`Error fetching WordPress post by slug ${req.params.slug}:`, error);
    res.status(500).json({
      error: 'Failed to fetch WordPress post',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/wordpress/pages/:slug
 * Fetch a single page by slug
 */
router.get('/pages/:slug', verifyWordPressConfig, async (req, res) => {
  try {
    const { slug } = req.params;
    const page = await wordpressService.getPageBySlug(slug);
    
    if (!page) {
      return res.status(404).json({
        error: 'Page not found',
        message: `No page found with slug: ${slug}`
      });
    }
    
    // Transform the page to fit our app's format
    const transformedPage = {
      id: page.id,
      title: page.title.rendered,
      slug: page.slug,
      date: page.modified, // Use modified date for consistency
      modified: page.modified,
      content: wordpressService.sanitizeContent(page.content.rendered),
      excerpt: '', // Empty excerpt for pages
      parent: page.parent,
      template: page.template,
      featuredImage: wordpressService.extractFeaturedImage(page),
      author: page._embedded?.author?.[0] ? {
        id: page._embedded.author[0].id,
        name: page._embedded.author[0].name,
        avatar: page._embedded.author[0].avatar_urls?.['96'] || null
      } : null,
      categories: [], // Empty categories for pages
      tags: [] // Empty tags for pages
    };
    
    res.json(transformedPage);
  } catch (error) {
    logger.error(`Error fetching WordPress page by slug ${req.params.slug}:`, error);
    res.status(500).json({
      error: 'Failed to fetch WordPress page',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/wordpress/categories
 * Fetch all WordPress categories
 */
router.get('/categories', verifyWordPressConfig, async (req, res) => {
  try {
    const categories = await wordpressService.getCategories();
    res.json(categories);
  } catch (error) {
    logger.error('Error fetching WordPress categories:', error);
    res.status(500).json({
      error: 'Failed to fetch WordPress categories',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/wordpress/config
 * Get the current WordPress configuration
 */
router.get('/config', checkPermission('feature', 'manage-wordpress'), async (req, res) => {
  try {
    // Hide API key in the response for security
    const config = {
      ...wordpressService.getConfig(),
      apiKey: wordpressService.getConfig().apiKey ? '********' : ''
    };
    
    res.json(config);
  } catch (error) {
    logger.error('Error fetching WordPress config:', error);
    res.status(500).json({
      error: 'Failed to fetch WordPress configuration',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * POST /api/wordpress/config
 * Update the WordPress configuration
 */
router.post('/config', checkPermission('feature', 'manage-wordpress'), async (req, res) => {
  try {
    const newConfig = req.body;
    
    // Validate the configuration
    const result = WordPressConfigSchema.safeParse(newConfig);
    if (!result.success) {
      return res.status(400).json({
        error: 'Invalid configuration',
        details: result.error.format()
      });
    }
    
    // If API key field is masked (********), keep the original value
    if (newConfig.apiKey === '********') {
      newConfig.apiKey = wordpressService.getConfig().apiKey;
    }
    
    // Update the configuration
    wordpressService.configure(newConfig);
    
    // Save configuration in the database for persistence
    await db.execute(sql`
      INSERT INTO site_settings (key, value)
      VALUES ('wordpress_config', ${JSON.stringify(newConfig)})
      ON CONFLICT (key) DO UPDATE
      SET value = ${JSON.stringify(newConfig)}
    `);
    
    res.json({
      success: true,
      message: 'WordPress configuration updated successfully'
    });
  } catch (error) {
    logger.error('Error updating WordPress config:', error);
    res.status(500).json({
      error: 'Failed to update WordPress configuration',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * POST /api/wordpress/test-connection
 * Test the connection to the WordPress site
 */
router.post('/test-connection', checkPermission('feature', 'manage-wordpress'), async (req, res) => {
  try {
    // Test connection by fetching a minimal amount of data
    const postsResponse = await wordpressService.getPosts({ perPage: 1, page: 1 });
    const pagesResponse = await wordpressService.getPageBySlug('home', false) ? 1 : 0;
    
    res.json({
      success: true,
      posts: Array.isArray(postsResponse.posts) ? postsResponse.posts.length : 0,
      pages: pagesResponse ? 1 : 0,
      message: 'Connection successful'
    });
  } catch (error) {
    logger.error('Error testing WordPress connection:', error);
    res.status(500).json({
      error: 'Failed to connect to WordPress',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/wordpress/stats
 * Get WordPress integration statistics
 */
router.get('/stats', checkPermission('feature', 'manage-wordpress'), async (req, res) => {
  try {
    // Get basic stats about the WordPress integration
    const config = wordpressService.getConfig();
    let connectionStatus = 'disconnected';
    let posts = 0;
    let pages = 0;
    let categories = 0;
    
    try {
      // Test connection
      if (config.wordpressUrl) {
        const postsData = await wordpressService.getPosts({ perPage: 1, page: 1 });
        posts = postsData.total || 0;
        
        const categoriesData = await wordpressService.getCategories();
        categories = categoriesData.length || 0;
        
        // If we got here, connection is working
        connectionStatus = 'connected';
      }
    } catch (error) {
      connectionStatus = 'disconnected';
    }
    
    // Get cache info - this is estimated based on typical data size
    const cacheSize = wordpressService.getCacheSize();
    const lastSync = wordpressService.getLastSyncTime();
    
    res.json({
      connectionStatus,
      posts,
      pages,
      categories,
      cacheSize,
      lastSync
    });
  } catch (error) {
    logger.error('Error fetching WordPress stats:', error);
    res.status(500).json({
      error: 'Failed to fetch WordPress statistics',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * POST /api/wordpress/clear-cache
 * Clear the WordPress content cache
 */
router.post('/clear-cache', checkPermission('feature', 'manage-wordpress'), async (req, res) => {
  try {
    const cleared = wordpressService.clearCache();
    
    res.json({
      success: true,
      cleared,
      message: 'WordPress cache cleared successfully'
    });
  } catch (error) {
    logger.error('Error clearing WordPress cache:', error);
    res.status(500).json({
      error: 'Failed to clear WordPress cache',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * POST /api/wordpress/sync
 * Force sync WordPress content
 */
router.post('/sync', checkPermission('feature', 'manage-wordpress'), async (req, res) => {
  try {
    // Manually trigger a sync by clearing cache and making sample requests
    wordpressService.clearCache();
    
    // Fetch some representative data to populate the cache
    await wordpressService.getPosts({ perPage: 10, page: 1 });
    await wordpressService.getCategories();
    
    // Update last sync time
    wordpressService.setLastSyncTime(new Date());
    
    res.json({
      success: true,
      message: 'WordPress content synced successfully'
    });
  } catch (error) {
    logger.error('Error syncing WordPress content:', error);
    res.status(500).json({
      error: 'Failed to sync WordPress content',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;