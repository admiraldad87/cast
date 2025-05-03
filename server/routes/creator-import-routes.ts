/**
 * Creator Import Routes
 * 
 * API endpoints for importing creators from external platforms.
 */

import { Express } from 'express';
import { creatorImportService } from '../services/creator-import-service';
import { logger } from '../utils/logger';
import { z } from 'zod';

// Schema for import request validation
const importYoutubeSchema = z.object({
  youtubeInput: z.string().min(1, 'YouTube channel URL, ID, or username is required'),
  numVideos: z.number().int().min(1).max(50).default(10)
});

/**
 * Register creator import routes
 * @param app Express application
 */
export function registerCreatorImportRoutes(app: Express): void {
  /**
   * Preview a YouTube channel before importing
   * GET /api/admin/creators/preview/youtube?url=<youtubeUrl>
   */
  app.get('/api/admin/creators/preview/youtube', async (req, res) => {
    try {
      // Check admin permissions
      if (!(req.user as any)?.isAdmin) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized. Admin access required.'
        });
      }

      const youtubeUrl = req.query.url as string;
      if (!youtubeUrl) {
        return res.status(400).json({
          success: false,
          message: 'YouTube URL parameter is required'
        });
      }

      const channelInfo = await creatorImportService.previewYouTubeCreator(youtubeUrl);
      
      return res.status(200).json({
        success: true,
        channelInfo
      });
    } catch (error) {
      logger.error('Error previewing YouTube channel:', error);
      return res.status(500).json({
        success: false,
        message: error.message || 'An error occurred while previewing the YouTube channel'
      });
    }
  });

  /**
   * Import a YouTube channel
   * POST /api/admin/creators/import/youtube
   */
  app.post('/api/admin/creators/import/youtube', async (req, res) => {
    try {
      // Check admin permissions
      if (!(req.user as any)?.isAdmin) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized. Admin access required.'
        });
      }

      // Validate request body
      const validationResult = importYoutubeSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({
          success: false,
          message: 'Invalid request data',
          errors: validationResult.error.errors
        });
      }

      const { youtubeInput, numVideos } = validationResult.data;
      
      // Import creator and videos
      const creator = await creatorImportService.importYouTubeCreator(youtubeInput, numVideos);
      
      return res.status(200).json({
        success: true,
        message: `Successfully imported ${creator.creator_channel_name} and their videos`,
        creator
      });
    } catch (error) {
      logger.error('Error importing YouTube channel:', error);
      return res.status(500).json({
        success: false,
        message: error.message || 'An error occurred while importing the YouTube channel'
      });
    }
  });
}