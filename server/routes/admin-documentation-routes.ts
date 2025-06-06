/**
 * Admin Documentation Management Routes
 * 
 * Provides endpoints for viewing and downloading documentation files
 */

import { Router } from 'express';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { verifyToken } from '../jwt-auth.js';
import { logger } from '../utils/logger.js';

const router = Router();

// JWT-based authentication middleware
const requireAuth = (req: any, res: any, next: any) => {
  const token = req.cookies?.jwt || req.headers.authorization?.split(' ')[1] || '';
  
  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  try {
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

/**
 * GET /api/admin/documentation/:path
 * Get content of a documentation file
 */
router.get('/:path(*)', requireAuth, async (req, res) => {
  try {
    // Check if user is admin
    if (!req.user?.isAdmin) {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const filePath = req.params.path;
    
    // Security: prevent directory traversal
    if (filePath.includes('..') || filePath.includes('~')) {
      return res.status(400).json({ message: 'Invalid file path' });
    }

    // Construct the full file path
    const fullPath = join(process.cwd(), filePath);
    
    logger.info(`Admin ${req.user.username} accessing documentation: ${filePath}`);

    try {
      const content = await readFile(fullPath, 'utf8');
      
      // Set appropriate content type based on file extension
      const extension = filePath.split('.').pop()?.toLowerCase();
      switch (extension) {
        case 'md':
          res.set('Content-Type', 'text/markdown');
          break;
        case 'json':
          res.set('Content-Type', 'application/json');
          break;
        case 'sql':
          res.set('Content-Type', 'text/plain');
          break;
        default:
          res.set('Content-Type', 'text/plain');
      }
      
      res.send(content);
    } catch (fileError) {
      logger.error(`File not found: ${fullPath}`, fileError);
      res.status(404).json({ 
        message: 'Documentation file not found',
        path: filePath
      });
    }

  } catch (error) {
    logger.error('Error accessing documentation:', error);
    res.status(500).json({ 
      message: 'Failed to access documentation',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/admin/documentation/download/:path
 * Download a documentation file
 */
router.get('/download/:path(*)', requireAuth, async (req, res) => {
  try {
    // Check if user is admin
    if (!req.user?.isAdmin) {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const filePath = req.params.path;
    
    // Security: prevent directory traversal
    if (filePath.includes('..') || filePath.includes('~')) {
      return res.status(400).json({ message: 'Invalid file path' });
    }

    // Construct the full file path
    const fullPath = join(process.cwd(), filePath);
    
    logger.info(`Admin ${req.user.username} downloading documentation: ${filePath}`);

    try {
      const content = await readFile(fullPath);
      const filename = filePath.split('/').pop() || 'document';
      
      res.set({
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${filename}"`
      });
      
      res.send(content);
    } catch (fileError) {
      logger.error(`File not found for download: ${fullPath}`, fileError);
      res.status(404).json({ 
        message: 'Documentation file not found',
        path: filePath
      });
    }

  } catch (error) {
    logger.error('Error downloading documentation:', error);
    res.status(500).json({ 
      message: 'Failed to download documentation',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * GET /api/admin/documentation/list
 * Get list of available documentation files
 */
router.get('/list', requireAuth, async (req, res) => {
  try {
    // Check if user is admin
    if (!req.user?.isAdmin) {
      return res.status(403).json({ message: 'Admin access required' });
    }

    // This would typically scan directories, but for security and simplicity,
    // we'll return the predefined list from the frontend
    const documentationList = [
      {
        title: 'Creek Import Instructions',
        path: 'docs/README.md',
        category: 'setup',
        type: 'markdown'
      },
      {
        title: 'Migration Package Documentation',
        path: 'ourcasts_migration_package/README.md',
        category: 'database',
        type: 'markdown'
      },
      {
        title: 'Complete Sitemap',
        path: 'ourcasts-complete-sitemap.md',
        category: 'reference',
        type: 'markdown'
      },
      {
        title: 'Admin API Routes',
        path: 'admin-api-routes.md',
        category: 'reference',
        type: 'markdown'
      },
      {
        title: 'Deployment Guide',
        path: 'database_migration_guide.md',
        category: 'deployment',
        type: 'markdown'
      }
    ];

    res.json({
      documents: documentationList,
      total: documentationList.length
    });

  } catch (error) {
    logger.error('Error listing documentation:', error);
    res.status(500).json({ 
      message: 'Failed to list documentation',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;