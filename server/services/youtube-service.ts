/**
 * YouTube API Service
 * 
 * This service provides functionality to interact with the YouTube Data API
 * to fetch channel information and videos for creator import.
 */

import axios from 'axios';
import { logger } from '../utils/logger';

interface YouTubeChannelResponse {
  items: {
    id: string;
    snippet: {
      title: string;
      description: string;
      customUrl: string;
      publishedAt: string;
      thumbnails: {
        default: { url: string };
        medium: { url: string };
        high: { url: string };
      };
    };
    statistics: {
      viewCount: string;
      subscriberCount: string;
      videoCount: string;
    };
  }[];
}

interface YouTubeVideoResponse {
  items: {
    id: string;
    snippet: {
      publishedAt: string;
      title: string;
      description: string;
      thumbnails: {
        default: { url: string };
        medium: { url: string };
        high: { url: string };
        standard?: { url: string };
        maxres?: { url: string };
      };
      channelId: string;
      channelTitle: string;
      tags?: string[];
    };
    statistics: {
      viewCount: string;
      likeCount: string;
      commentCount: string;
    };
  }[];
  nextPageToken?: string;
}

export interface YouTubeCreatorData {
  channelId: string;
  title: string;
  description: string;
  customUrl: string;
  thumbnailUrl: string;
  subscriberCount: number;
  videoCount: number;
  viewCount: number;
}

export interface YouTubeVideoData {
  videoId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  publishedAt: string;
  tags: string[];
  viewCount: number;
  likeCount: number;
  channelId: string;
  channelTitle: string;
}

class YouTubeService {
  private apiKey: string;
  private baseUrl = 'https://www.googleapis.com/youtube/v3';

  constructor() {
    if (!process.env.YOUTUBE_API_KEY) {
      throw new Error('YOUTUBE_API_KEY environment variable must be set');
    }
    this.apiKey = process.env.YOUTUBE_API_KEY;
  }

  /**
   * Extract channel ID from various YouTube URL formats
   * @param channelInput Channel ID, username, or URL
   */
  extractChannelId(channelInput: string): string {
    // If it's already a channel ID (starts with UC)
    if (/^UC[\w-]{21}[AQgw]$/.test(channelInput)) {
      return channelInput;
    }

    try {
      // If it's a URL, parse it
      if (channelInput.includes('youtube.com') || channelInput.includes('youtu.be')) {
        const url = new URL(channelInput);
        
        // Handle channel URLs
        if (url.pathname.startsWith('/channel/')) {
          return url.pathname.split('/channel/')[1].split('/')[0];
        }
        
        // Handle user URLs
        if (url.pathname.startsWith('/user/') || url.pathname.startsWith('/c/')) {
          // We'll need to make an API call to get the channel ID from username
          return url.pathname.split('/')[2];
        }
        
        // Handle @username URLs
        if (url.pathname.startsWith('/@')) {
          return url.pathname.substring(2);
        }
      }
      
      // If it's a username without URL (just return it for further processing)
      return channelInput;
    } catch (error) {
      logger.error('Error extracting channel ID:', error);
      // Just return the input as is if we can't parse it
      return channelInput;
    }
  }

  /**
   * Get channel information by channel ID
   * @param channelId YouTube channel ID, username, or URL
   */
  async getChannelInfo(channelInput: string): Promise<YouTubeCreatorData> {
    try {
      const channelId = this.extractChannelId(channelInput);
      let endpoint = '';
      let params: Record<string, string> = {};
      
      // If it looks like a channel ID (starts with UC)
      if (/^UC[\w-]{21}[AQgw]$/.test(channelId)) {
        endpoint = `${this.baseUrl}/channels`;
        params = {
          part: 'snippet,statistics',
          id: channelId,
          key: this.apiKey
        };
      } 
      // If it's a username (with @ or not)
      else {
        const formattedUsername = channelId.startsWith('@') ? channelId : `@${channelId}`;
        endpoint = `${this.baseUrl}/channels`;
        params = {
          part: 'snippet,statistics',
          forHandle: formattedUsername,
          key: this.apiKey
        };
      }
      
      const response = await axios.get<YouTubeChannelResponse>(endpoint, { params });
      
      if (!response.data.items || response.data.items.length === 0) {
        throw new Error(`No YouTube channel found for: ${channelInput}`);
      }
      
      const channel = response.data.items[0];
      
      return {
        channelId: channel.id,
        title: channel.snippet.title,
        description: channel.snippet.description,
        customUrl: channel.snippet.customUrl,
        thumbnailUrl: channel.snippet.thumbnails.high.url,
        subscriberCount: parseInt(channel.statistics.subscriberCount),
        videoCount: parseInt(channel.statistics.videoCount),
        viewCount: parseInt(channel.statistics.viewCount)
      };
    } catch (error) {
      logger.error('Error fetching YouTube channel:', error);
      throw new Error(`Failed to fetch YouTube channel: ${error.message}`);
    }
  }

  /**
   * Get latest videos from a channel
   * @param channelId YouTube channel ID
   * @param maxResults Maximum number of videos to return
   */
  async getChannelVideos(channelId: string, maxResults = 10): Promise<YouTubeVideoData[]> {
    try {
      // Step 1: Get uploaded videos playlist ID
      const channelResponse = await axios.get(`${this.baseUrl}/channels`, {
        params: {
          part: 'contentDetails',
          id: channelId,
          key: this.apiKey
        }
      });
      
      if (!channelResponse.data.items || channelResponse.data.items.length === 0) {
        throw new Error(`No YouTube channel found for ID: ${channelId}`);
      }
      
      const uploadsPlaylistId = channelResponse.data.items[0].contentDetails.relatedPlaylists.uploads;
      
      // Step 2: Get videos from the uploads playlist
      const playlistResponse = await axios.get(`${this.baseUrl}/playlistItems`, {
        params: {
          part: 'snippet',
          playlistId: uploadsPlaylistId,
          maxResults,
          key: this.apiKey
        }
      });
      
      if (!playlistResponse.data.items || playlistResponse.data.items.length === 0) {
        return [];
      }
      
      // Step 3: Get detailed video information for each video
      const videoIds = playlistResponse.data.items.map(item => item.snippet.resourceId.videoId).join(',');
      
      const videosResponse = await axios.get<YouTubeVideoResponse>(`${this.baseUrl}/videos`, {
        params: {
          part: 'snippet,statistics',
          id: videoIds,
          key: this.apiKey
        }
      });
      
      if (!videosResponse.data.items || videosResponse.data.items.length === 0) {
        return [];
      }
      
      // Process and return the video data
      return videosResponse.data.items.map(item => ({
        videoId: item.id,
        title: item.snippet.title,
        description: item.snippet.description,
        thumbnailUrl: this.getBestThumbnail(item.snippet.thumbnails),
        publishedAt: item.snippet.publishedAt,
        tags: item.snippet.tags || [],
        viewCount: parseInt(item.statistics.viewCount) || 0,
        likeCount: parseInt(item.statistics.likeCount) || 0,
        channelId: item.snippet.channelId,
        channelTitle: item.snippet.channelTitle
      }));
    } catch (error) {
      logger.error('Error fetching YouTube videos:', error);
      throw new Error(`Failed to fetch YouTube videos: ${error.message}`);
    }
  }

  /**
   * Get the best quality thumbnail from available options
   */
  private getBestThumbnail(thumbnails: any): string {
    if (thumbnails.maxres) return thumbnails.maxres.url;
    if (thumbnails.standard) return thumbnails.standard.url;
    if (thumbnails.high) return thumbnails.high.url;
    if (thumbnails.medium) return thumbnails.medium.url;
    return thumbnails.default.url;
  }

  /**
   * Generate a watch URL for a YouTube video
   * @param videoId YouTube video ID
   */
  getVideoUrl(videoId: string): string {
    return `https://www.youtube.com/watch?v=${videoId}`;
  }

  /**
   * Generate a channel URL
   * @param channelId YouTube channel ID
   */
  getChannelUrl(channelId: string): string {
    return `https://www.youtube.com/channel/${channelId}`;
  }
}

// Export as singleton
export const youtubeService = new YouTubeService();