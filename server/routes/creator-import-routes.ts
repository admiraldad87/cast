/**
 * Creator Import Routes
 * 
 * API endpoints for importing creators from external platforms.
 */

import { Router } from 'express';
import { z } from 'zod';
import { creatorImportService } from '../services/creator-import-service';
import { logger } from '../utils/logger';
import { checkPermission } from '../middleware/permission-middleware';

const router = Router();

// Schema for YouTube creator import
const importYouTubeCreatorSchema = z.object({
  youtubeInput: z.string().min(1, "YouTube channel URL, ID, or username is required"),
  numVideos: z.number().int().min(1).max(50).default(10)
});

// Import a YouTube creator and their videos
router.post('/api/admin/creators/import/youtube', checkPermission('manage-creators'), async (req, res) => {
  try {
    // Check if the user is an admin
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // Validate request body
    const validationResult = importYouTubeCreatorSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ 
        error: 'Invalid request data', 
        details: validationResult.error.format() 
      });
    }
    
    const { youtubeInput, numVideos } = validationResult.data;
    
    logger.info(`Admin ${req.user.username} is importing YouTube creator: ${youtubeInput}`);
    
    // Import the creator and their videos
    const importedCreator = await creatorImportService.importYouTubeCreator(
      youtubeInput,
      numVideos,
      req.user.id
    );
    
    return res.status(201).json({
      success: true,
      message: `Successfully imported creator: ${importedCreator.creator_channel_name}`,
      creator: importedCreator
    });
  } catch (error) {
    logger.error('Error in YouTube creator import endpoint:', error);
    return res.status(500).json({ 
      error: 'Failed to import YouTube creator', 
      message: error.message 
    });
  }
});

// Check if a YouTube channel exists and return preview data
router.get('/api/admin/creators/preview/youtube', checkPermission('manage-creators'), async (req, res) => {
  try {
    // Check if the user is an admin
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // Get the YouTube URL from query params
    const youtubeInput = req.query.url as string;
    if (!youtubeInput) {
      return res.status(400).json({ error: 'YouTube URL is required' });
    }
    
    // Get the creator import service
    const { youtubeService } = await import('../services/youtube-service');
    
    // Fetch channel info
    const channelInfo = await youtubeService.getChannelInfo(youtubeInput);
    
    return res.json({
      success: true,
      channelInfo
    });
  } catch (error) {
    logger.error('Error in YouTube channel preview endpoint:', error);
    return res.status(500).json({ 
      error: 'Failed to fetch YouTube channel preview', 
      message: error.message 
    });
  }
});

export default router;