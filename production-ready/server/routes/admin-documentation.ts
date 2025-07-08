
import express from 'express';
import { checkPermission } from '../middleware/check-permission';
import fs from 'fs/promises';
import path from 'path';
import { logger } from '../utils/logger';

const router = express.Router();

// Get documentation file content
router.get('/api/admin/documentation/:filePath(*)', checkPermission('admin'), async (req, res) => {
  try {
    const filePath = decodeURIComponent(req.params.filePath);
    const fullPath = path.join(process.cwd(), filePath);
    
    // Security check - ensure the path is within the project directory
    const resolvedPath = path.resolve(fullPath);
    const projectRoot = path.resolve(process.cwd());
    
    if (!resolvedPath.startsWith(projectRoot)) {
      return res.status(403).json({ error: 'Access denied: Path outside project directory' });
    }
    
    // Check if file exists
    try {
      await fs.access(resolvedPath);
    } catch {
      return res.status(404).json({ error: 'Documentation file not found' });
    }
    
    // Read and return file content
    const content = await fs.readFile(resolvedPath, 'utf-8');
    res.set('Content-Type', 'text/plain');
    res.send(content);
    
  } catch (error) {
    logger.error('Error reading documentation file:', error);
    res.status(500).json({ error: 'Failed to read documentation file' });
  }
});

// Download documentation file
router.get('/api/admin/documentation/download/:filePath(*)', checkPermission('admin'), async (req, res) => {
  try {
    const filePath = decodeURIComponent(req.params.filePath);
    const fullPath = path.join(process.cwd(), filePath);
    
    // Security check - ensure the path is within the project directory
    const resolvedPath = path.resolve(fullPath);
    const projectRoot = path.resolve(process.cwd());
    
    if (!resolvedPath.startsWith(projectRoot)) {
      return res.status(403).json({ error: 'Access denied: Path outside project directory' });
    }
    
    // Check if file exists
    try {
      await fs.access(resolvedPath);
    } catch {
      return res.status(404).json({ error: 'Documentation file not found' });
    }
    
    // Set headers for download
    const fileName = path.basename(filePath);
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Type', 'application/octet-stream');
    
    // Stream the file
    const content = await fs.readFile(resolvedPath);
    res.send(content);
    
  } catch (error) {
    logger.error('Error downloading documentation file:', error);
    res.status(500).json({ error: 'Failed to download documentation file' });
  }
});

// List all available documentation files
router.get('/api/admin/documentation', checkPermission('admin'), async (req, res) => {
  try {
    const documentationPaths = [
      'docs/README.md',
      'ourcasts_migration_package/README.md',
      'docs/CREATE_NEW_PAGE.md',
      'docs/PERMISSIONS.md',
      'docs/RECENT_CHANGES.md',
      'docs/SITE_IMPROVEMENT_TODO.md',
      'ourcasts-complete-sitemap.md',
      'admin-api-routes.md',
      'database_migration_guide.md'
    ];
    
    const availableFiles = [];
    
    for (const docPath of documentationPaths) {
      try {
        const fullPath = path.join(process.cwd(), docPath);
        const stats = await fs.stat(fullPath);
        availableFiles.push({
          path: docPath,
          size: stats.size,
          lastModified: stats.mtime,
          exists: true
        });
      } catch {
        availableFiles.push({
          path: docPath,
          exists: false
        });
      }
    }
    
    res.json({ files: availableFiles });
    
  } catch (error) {
    logger.error('Error listing documentation files:', error);
    res.status(500).json({ error: 'Failed to list documentation files' });
  }
});

export default router;
