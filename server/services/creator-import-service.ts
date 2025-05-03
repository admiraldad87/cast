/**
 * Creator Import Service
 * 
 * This service handles importing creators and their content from external platforms.
 */

import { db } from '@db';
import { creators, casts } from '@db/schema';
import { youtubeService } from './youtube-service';
import { logger } from '../utils/logger';

interface ImportedCreator {
  id: number;
  username: string;
  creator_channel_name: string;
}

class CreatorImportService {
  /**
   * Import a YouTube creator and their recent videos as casts
   * @param youtubeInput YouTube channel URL, ID, or username
   * @param numVideos Number of videos to import (default: 10)
   * @param adminUserId The admin user ID performing the import
   */
  async importYouTubeCreator(
    youtubeInput: string,
    numVideos = 10,
    adminUserId: number
  ): Promise<ImportedCreator> {
    try {
      // Step 1: Get channel info from YouTube API
      logger.info(`Importing YouTube creator: ${youtubeInput}`);
      const channelInfo = await youtubeService.getChannelInfo(youtubeInput);
      
      // Check if creator already exists with this channel URL
      const youtubeUrl = youtubeService.getChannelUrl(channelInfo.channelId);
      const existingCreator = await db.query.creators.findFirst({
        where: (creators, { eq }) => eq(creators.creator_channel_youtube, youtubeUrl)
      });
      
      if (existingCreator) {
        logger.info(`Creator already exists with YouTube channel: ${youtubeUrl}`);
        return existingCreator;
      }
      
      // Step 2: Create a new creator record
      // Prepare a URL-friendly channel name without spaces
      const urlFriendlyName = channelInfo.title
        .replace(/[^\w\s]/gi, '') // Remove special characters
        .replace(/\s+/g, '') // Remove spaces
        .substring(0, 50); // Truncate if too long
      
      const [createdCreator] = await db
        .insert(creators)
        .values({
          creator_channel_name: channelInfo.title,
          creator_channel_description: channelInfo.description,
          creator_channel_youtube: youtubeUrl,
          avatarUrl: channelInfo.thumbnailUrl,
          username: urlFriendlyName,
          creator_type: "mixed", // Default type
          followers: channelInfo.subscriberCount,
          // Admin fields
          admin_notes: `Imported from YouTube on ${new Date().toISOString()}. Channel has ${channelInfo.subscriberCount} subscribers and ${channelInfo.videoCount} videos.`,
          internal_rating: 50, // Default middle rating
          content_quality_score: 50, // Default middle score
          last_review_date: new Date(),
          reviewed_by: adminUserId,
          // Set as unclaimed (null userId)
          userId: null,
          verified: false
        })
        .returning();
      
      if (!createdCreator) {
        throw new Error('Failed to create creator record');
      }
      
      logger.info(`Created creator record for: ${channelInfo.title} (ID: ${createdCreator.id})`);
      
      // Step 3: Import recent videos as casts
      const videos = await youtubeService.getChannelVideos(channelInfo.channelId, numVideos);
      
      for (const video of videos) {
        const videoUrl = youtubeService.getVideoUrl(video.videoId);
        
        // Check if cast already exists with this URL
        const existingCast = await db.query.casts.findFirst({
          where: (casts, { eq }) => eq(casts.url, videoUrl)
        });
        
        if (existingCast) {
          logger.info(`Cast already exists for video: ${video.title}`);
          continue;
        }
        
        // Create cast record
        await db
          .insert(casts)
          .values({
            title: video.title,
            description: video.description,
            url: videoUrl,
            thumbnailUrl: video.thumbnailUrl,
            creatorId: createdCreator.id,
            createdAt: new Date(video.publishedAt),
            tags: video.tags.slice(0, 10), // Limit to 10 tags
            likes: video.likeCount,
            views: video.viewCount
          });
        
        logger.info(`Imported cast: ${video.title}`);
      }
      
      return createdCreator;
    } catch (error) {
      logger.error('Error importing YouTube creator:', error);
      throw new Error(`Failed to import YouTube creator: ${error.message}`);
    }
  }
}

// Export as singleton
export const creatorImportService = new CreatorImportService();