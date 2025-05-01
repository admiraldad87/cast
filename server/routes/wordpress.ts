import { Router } from 'express';
import wordpressService, { WordPressConfig } from '../services/wordpress-service';
import { checkPermission } from '../middleware/check-permission';
import fs from 'fs';
import path from 'path';

const router = Router();

// Ensure only admins can access configuration endpoints
const requireAdmin = [checkPermission('feature', 'manage-wordpress')];

// Get WordPress configuration
router.get('/config', requireAdmin, async (req, res) => {
  try {
    const config = wordpressService.getConfig();
    res.json(config);
  } catch (error) {
    console.error('Error fetching WordPress config:', error);
    res.status(500).json({ 
      error: 'Failed to fetch WordPress configuration',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Update WordPress configuration
router.post('/config', requireAdmin, async (req, res) => {
  try {
    const config = req.body as Partial<WordPressConfig>;
    const updatedConfig = await wordpressService.setConfig(config);
    res.json(updatedConfig);
  } catch (error) {
    console.error('Error updating WordPress config:', error);
    res.status(500).json({ 
      error: 'Failed to update WordPress configuration',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Test WordPress connection
router.post('/test-connection', requireAdmin, async (req, res) => {
  try {
    const { url, apiPath } = req.body;
    
    // Temporarily set config for test
    const originalConfig = wordpressService.getConfig();
    await wordpressService.setConfig({ url, apiPath });
    
    const result = await wordpressService.testConnection();
    
    // Restore original config if test fails
    if (!result.success) {
      await wordpressService.setConfig(originalConfig);
    }
    
    if (result.success) {
      res.json({ success: true, message: result.message });
    } else {
      res.status(400).json({ success: false, message: result.message });
    }
  } catch (error) {
    console.error('Error testing WordPress connection:', error);
    res.status(500).json({ 
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Clear WordPress cache
router.post('/clear-cache', requireAdmin, async (req, res) => {
  try {
    const count = wordpressService.clearCache();
    res.json({ 
      success: true, 
      message: `Cleared ${count} items from WordPress cache`,
      count
    });
  } catch (error) {
    console.error('Error clearing WordPress cache:', error);
    res.status(500).json({ 
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get WordPress cache stats
router.get('/stats', requireAdmin, async (req, res) => {
  try {
    const stats = wordpressService.getCacheStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching WordPress cache stats:', error);
    res.status(500).json({ 
      error: 'Failed to fetch WordPress cache statistics',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Manual sync WordPress content
router.post('/sync', requireAdmin, async (req, res) => {
  try {
    const result = await wordpressService.syncContent();
    res.json({
      success: true,
      message: `Synced ${result.posts} posts and ${result.pages} pages`,
      result
    });
  } catch (error) {
    console.error('Error syncing WordPress content:', error);
    res.status(500).json({ 
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get all WordPress posts (paginated)
router.get('/posts', async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.per_page as string) || 10;
    const categories = req.query.categories ? 
      (req.query.categories as string).split(',').map(Number) : [];
    const tags = req.query.tags ? 
      (req.query.tags as string).split(',').map(Number) : [];
    const search = req.query.search as string || '';
    
    const result = await wordpressService.getPosts(
      page, 
      perPage,
      categories,
      tags,
      search
    );
    
    res.json(result);
  } catch (error) {
    console.error('Error fetching WordPress posts:', error);
    res.status(500).json({ 
      error: 'Failed to fetch WordPress posts',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get a single WordPress post by slug
router.get('/posts/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    
    const post = await wordpressService.getPost(slug);
    res.json(post);
  } catch (error) {
    console.error(`Error fetching WordPress post ${req.params.slug}:`, error);
    
    if (error instanceof Error && error.message.includes('not found')) {
      return res.status(404).json({ 
        error: 'Post not found',
        message: `No post found with slug "${req.params.slug}"`
      });
    }
    
    res.status(500).json({ 
      error: 'Failed to fetch WordPress post',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get a single WordPress page by slug
router.get('/pages/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    
    const page = await wordpressService.getPage(slug);
    res.json(page);
  } catch (error) {
    console.error(`Error fetching WordPress page ${req.params.slug}:`, error);
    
    if (error instanceof Error && error.message.includes('not found')) {
      return res.status(404).json({ 
        error: 'Page not found',
        message: `No page found with slug "${req.params.slug}"`
      });
    }
    
    res.status(500).json({ 
      error: 'Failed to fetch WordPress page',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get all WordPress categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await wordpressService.getCategories();
    res.json(categories);
  } catch (error) {
    console.error('Error fetching WordPress categories:', error);
    res.status(500).json({ 
      error: 'Failed to fetch WordPress categories',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get all WordPress tags
router.get('/tags', async (req, res) => {
  try {
    const tags = await wordpressService.getTags();
    res.json(tags);
  } catch (error) {
    console.error('Error fetching WordPress tags:', error);
    res.status(500).json({ 
      error: 'Failed to fetch WordPress tags',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;