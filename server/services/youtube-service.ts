/**
 * YouTube API Service
 * 
 * This service provides functionality to interact with the YouTube Data API
 * to fetch channel information and videos for creator import.
 */

import axios from 'axios';
import { logger } from '../utils/logger';

// Types for YouTube API responses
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

// Extracted creator data type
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

// Extracted video data type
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
    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) {
      throw new Error('YouTube API key is required but not provided');
    }
    this.apiKey = apiKey;
  }

  /**
   * Extract channel ID from various YouTube URL formats
   * @param channelInput Channel ID, username, or URL
   */
  extractChannelId(channelInput: string): string {
    // If it's already a channel ID format (starts with UC...)
    if (/^UC[\w-]{21,24}$/.test(channelInput)) {
      return channelInput;
    }
    
    // Handle different URL formats
    try {
      const url = new URL(channelInput);
      const pathname = url.pathname;
      
      // Handle channel URLs
      if (pathname.includes('/channel/')) {
        const match = pathname.match(/\/channel\/(UC[\w-]{21,24})/);
        if (match && match[1]) return match[1];
      }
      
      // Handle custom URLs
      if (pathname.includes('/c/') || pathname.includes('/@')) {
        // We'll need to do an API call to get the channel ID from the custom URL
        // Just extract the username/custom name for now
        const customName = pathname.replace(/^\/(c|@)\//, '');
        return customName; // Will need further processing
      }
      
      // Handle user URLs
      if (pathname.includes('/user/')) {
        const match = pathname.match(/\/user\/([^/]+)/);
        if (match && match[1]) return match[1]; // Will need further processing
      }
    } catch (error) {
      // Not a URL, might be a username
      return channelInput;
    }
    
    // Return as is if we couldn't parse
    return channelInput;
  }

  /**
   * Get channel information by channel ID
   * @param channelId YouTube channel ID, username, or URL
   */
  async getChannelInfo(channelInput: string): Promise<YouTubeCreatorData> {
    const channelId = this.extractChannelId(channelInput);
    
    try {
      // Try first assuming it's a channel ID
      let response = await axios.get<YouTubeChannelResponse>(`${this.baseUrl}/channels`, {
        params: {
          part: 'snippet,statistics',
          id: channelId,
          key: this.apiKey
        }
      });
      
      // If no items returned, try searching by username or custom URL name
      if (response.data.items.length === 0) {
        logger.info(`No channel found by ID, trying as a username: ${channelId}`);
        
        // Try as a forUsername parameter
        response = await axios.get<YouTubeChannelResponse>(`${this.baseUrl}/channels`, {
          params: {
            part: 'snippet,statistics',
            forUsername: channelId,
            key: this.apiKey
          }
        });
        
        // If still no results, search for the custom URL
        if (response.data.items.length === 0) {
          logger.info(`No channel found by username, searching: ${channelId}`);
          const searchResponse = await axios.get(`${this.baseUrl}/search`, {
            params: {
              part: 'snippet',
              q: channelId,
              type: 'channel',
              maxResults: 1,
              key: this.apiKey
            }
          });
          
          if (searchResponse.data.items.length > 0) {
            const foundChannelId = searchResponse.data.items[0].id.channelId;
            response = await axios.get<YouTubeChannelResponse>(`${this.baseUrl}/channels`, {
              params: {
                part: 'snippet,statistics',
                id: foundChannelId,
                key: this.apiKey
              }
            });
          } else {
            throw new Error(`No YouTube channel found for input: ${channelInput}`);
          }
        }
      }
      
      const channelData = response.data.items[0];
      
      if (!channelData) {
        throw new Error(`No YouTube channel found for input: ${channelInput}`);
      }
      
      return {
        channelId: channelData.id,
        title: channelData.snippet.title,
        description: channelData.snippet.description,
        customUrl: channelData.snippet.customUrl,
        thumbnailUrl: channelData.snippet.thumbnails.high.url,
        subscriberCount: parseInt(channelData.statistics.subscriberCount, 10),
        videoCount: parseInt(channelData.statistics.videoCount, 10),
        viewCount: parseInt(channelData.statistics.viewCount, 10)
      };
    } catch (error) {
      logger.error('Error fetching YouTube channel info:', error);
      throw new Error(`Failed to fetch YouTube channel information: ${error.message}`);
    }
  }

  /**
   * Get latest videos from a channel
   * @param channelId YouTube channel ID
   * @param maxResults Maximum number of videos to return
   */
  async getChannelVideos(channelId: string, maxResults = 10): Promise<YouTubeVideoData[]> {
    try {
      // First, get the uploads playlist ID for the channel
      const channelResponse = await axios.get<YouTubeChannelResponse>(`${this.baseUrl}/channels`, {
        params: {
          part: 'contentDetails',
          id: channelId,
          key: this.apiKey
        }
      });
      
      if (channelResponse.data.items.length === 0) {
        throw new Error(`No channel found with ID: ${channelId}`);
      }
      
      // Get the uploads playlist ID
      const uploadsPlaylistId = channelResponse.data.items[0].contentDetails?.relatedPlaylists?.uploads;
      
      if (!uploadsPlaylistId) {
        throw new Error(`No uploads playlist found for channel: ${channelId}`);
      }
      
      // Get videos from the uploads playlist
      const playlistResponse = await axios.get(`${this.baseUrl}/playlistItems`, {
        params: {
          part: 'snippet',
          playlistId: uploadsPlaylistId,
          maxResults: maxResults,
          key: this.apiKey
        }
      });
      
      if (playlistResponse.data.items.length === 0) {
        return [];
      }
      
      // Extract video IDs
      const videoIds = playlistResponse.data.items.map(item => item.snippet.resourceId.videoId).join(',');
      
      // Get detailed video information
      const videosResponse = await axios.get<YouTubeVideoResponse>(`${this.baseUrl}/videos`, {
        params: {
          part: 'snippet,statistics',
          id: videoIds,
          key: this.apiKey
        }
      });
      
      // Map to our video data format
      return videosResponse.data.items.map(video => {
        const thumbnailUrl = 
          video.snippet.thumbnails.maxres?.url || 
          video.snippet.thumbnails.standard?.url ||
          video.snippet.thumbnails.high?.url;
        
        return {
          videoId: video.id,
          title: video.snippet.title,
          description: video.snippet.description,
          thumbnailUrl,
          publishedAt: video.snippet.publishedAt,
          tags: video.snippet.tags || [],
          viewCount: parseInt(video.statistics.viewCount, 10),
          likeCount: parseInt(video.statistics.likeCount, 10),
          channelId: video.snippet.channelId,
          channelTitle: video.snippet.channelTitle
        };
      });
    } catch (error) {
      logger.error('Error fetching YouTube channel videos:', error);
      throw new Error(`Failed to fetch YouTube videos: ${error.message}`);
    }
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