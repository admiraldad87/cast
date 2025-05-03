/**
 * Creator Import Service
 * 
 * Service for importing creators and their content from external platforms
 * Currently supports YouTube
 */

import { db } from '../db';
import { creators as creatorsTable, casts as castsTable } from '../../db/schema';
import { eq } from 'drizzle-orm';
import { youtubeService, YouTubeCreatorData, YouTubeVideoData } from './youtube-service';
import { toSlug } from '../utils/string-utils';
import { logger } from '../utils/logger';

// Interface for imported creator result
export interface ImportedCreator {
  id: number;
  username: string;
  creator_channel_name: string;
  avatarUrl?: string;
}

class CreatorImportService {
  /**
   * Preview a YouTube channel before importing
   * @param channelInput YouTube channel URL, ID, or username
   */
  async previewYouTubeCreator(channelInput: string): Promise<YouTubeCreatorData> {
    try {
      return await youtubeService.getChannelInfo(channelInput);
    } catch (error) {
      logger.error('Error previewing YouTube creator:', error);
      throw new Error(`Failed to preview YouTube creator: ${error.message}`);
    }
  }

  /**
   * Import a creator from YouTube
   * @param channelInput YouTube channel URL, ID, or username
   * @param numVideos Number of videos to import (1-50)
   */
  async importYouTubeCreator(channelInput: string, numVideos: number = 10): Promise<ImportedCreator> {
    try {
      // Step 1: Get channel info
      const channelInfo = await youtubeService.getChannelInfo(channelInput);
      
      // Step 2: Create or update a creator
      const existingCreator = await db.select()
        .from(creatorsTable)
        .where(eq(creatorsTable.creator_channel_youtube, channelInfo.channelId))
        .execute();
      
      let creator;
      
      if (existingCreator.length > 0) {
        // Update the existing creator
        creator = existingCreator[0];
        await db.update(creatorsTable)
          .set({
            creator_channel_name: channelInfo.title,
            creator_channel_description: channelInfo.description,
            avatarUrl: channelInfo.thumbnailUrl,
            creator_subscriber_count: channelInfo.subscriberCount
          })
          .where(eq(creatorsTable.id, creator.id))
          .execute();
      } else {
        // Create a new creator
        const creatorUsername = `@${toSlug(channelInfo.title)}`;
        
        // Check if the username already exists
        const existingUsername = await db.select()
          .from(creatorsTable)
          .where(eq(creatorsTable.username, creatorUsername))
          .execute();
        
        const finalUsername = existingUsername.length > 0 
          ? `@${toSlug(channelInfo.title)}-${Date.now().toString().substring(8)}` 
          : creatorUsername;
        
        const [newCreator] = await db.insert(creatorsTable)
          .values({
            username: finalUsername,
            creator_channel_name: channelInfo.title,
            creator_channel_description: channelInfo.description,
            creator_channel_youtube: channelInfo.channelId,
            avatarUrl: channelInfo.thumbnailUrl,
            creator_subscriber_count: channelInfo.subscriberCount,
            creator_type: 'mixed', // Default type, admin can change later
            creator_is_unclaimed: true // Mark as unclaimed
          })
          .returning()
          .execute();
        
        creator = newCreator;
      }
      
      // Step 3: Import videos as casts
      if (creator) {
        await this.importYouTubeVideos(channelInfo.channelId, creator.id, numVideos);
      }
      
      return {
        id: creator.id,
        username: creator.username,
        creator_channel_name: creator.creator_channel_name,
        avatarUrl: creator.avatarUrl
      };
    } catch (error) {
      logger.error('Error importing YouTube creator:', error);
      throw new Error(`Failed to import YouTube creator: ${error.message}`);
    }
  }

  /**
   * Import videos from a YouTube channel as casts
   * @param channelId YouTube channel ID
   * @param creatorId Creator ID in our database
   * @param numVideos Number of videos to import
   */
  private async importYouTubeVideos(channelId: string, creatorId: number, numVideos: number): Promise<void> {
    try {
      // Get videos from YouTube API
      const videos = await youtubeService.getChannelVideos(channelId, numVideos);
      
      // Process each video
      for (const video of videos) {
        // Check if this video is already imported
        const existingCast = await db.select()
          .from(castsTable)
          .where(eq(castsTable.url, youtubeService.getVideoUrl(video.videoId)))
          .execute();
        
        if (existingCast.length === 0) {
          // Create a new cast
          // Note: We intentionally set likes to 0 instead of importing YouTube likes
          // as YouTube likes should not count as native app likes
          await db.insert(castsTable)
            .values({
              title: video.title,
              description: video.description,
              url: youtubeService.getVideoUrl(video.videoId),
              thumbnailUrl: video.thumbnailUrl,
              creatorId: creatorId,
              platform: 'youtube',
              views: video.viewCount,
              likes: 0, // Always set to 0 instead of using video.likeCount
              createdAt: new Date(video.publishedAt)
            })
            .execute();
        }
      }
    } catch (error) {
      logger.error('Error importing YouTube videos:', error);
      throw new Error(`Failed to import YouTube videos: ${error.message}`);
    }
  }
}

// Export as singleton
export const creatorImportService = new CreatorImportService();