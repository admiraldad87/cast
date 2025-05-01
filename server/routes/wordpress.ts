/**
 * WordPress Integration Routes
 * 
 * This module provides routes to fetch content from WordPress and transform
 * it to fit within our application's styling and layout.
 */

import { Router } from 'express';
import { wordpressService } from '../services/wordpress-service';
import { logger } from '../utils/logger';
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

export default router;