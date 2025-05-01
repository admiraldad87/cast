/**
 * WordPress Service
 * 
 * This service handles communication with a WordPress site via the REST API
 * to fetch content, transform it, and make it available to the OurCasts application.
 */

import axios from 'axios';
import { logger } from '../utils/logger';
import { z } from 'zod';
import NodeCache from 'node-cache';

// Define the schema for WordPress configuration
export const WordPressConfigSchema = z.object({
  siteUrl: z.string().url().min(1),
  apiPath: z.string().default('/wp-json/wp/v2'),
  apiKey: z.string().optional(),
  cacheDuration: z.number().min(0).default(300), // in seconds
  categories: z.array(z.number()).optional(),
  tags: z.array(z.number()).optional(),
  contentTypes: z.array(z.string()).default(['posts', 'pages']),
  customEndpoints: z.array(z.string()).optional(),
});

export type WordPressConfig = z.infer<typeof WordPressConfigSchema>;

// WordPress post/page interfaces
export interface WordPressPost {
  id: number;
  date: string;
  modified: string;
  slug: string;
  status: string;
  type: string;
  link: string;
  title: {
    rendered: string;
  };
  content: {
    rendered: string;
    protected: boolean;
  };
  excerpt: {
    rendered: string;
    protected: boolean;
  };
  author: number;
  featured_media: number;
  categories?: number[];
  tags?: number[];
  _embedded?: {
    author?: Array<{
      id: number;
      name: string;
      url: string;
      avatar_urls?: Record<string, string>;
    }>;
    'wp:featuredmedia'?: Array<{
      id: number;
      source_url: string;
      alt_text?: string;
      media_details?: {
        width: number;
        height: number;
        sizes?: Record<string, { source_url: string }>;
      };
    }>;
  };
}

export interface WordPressCategoryTag {
  id: number;
  count: number;
  description: string;
  link: string;
  name: string;
  slug: string;
  taxonomy: string;
  parent: number;
}

class WordPressService {
  private config: WordPressConfig = {
    siteUrl: '',
    apiPath: '/wp-json/wp/v2',
    cacheDuration: 300,
    contentTypes: ['posts', 'pages'],
  };
  
  private cache: NodeCache;
  private lastSyncTime: Date | null = null;
  private ready = false;

  constructor() {
    // Initialize cache with default TTL of 5 minutes
    this.cache = new NodeCache({
      stdTTL: 300,
      checkperiod: 120,
    });
  }

  /**
   * Configure the WordPress service
   */
  configure(config: Partial<WordPressConfig>): void {
    this.config = {
      ...this.config,
      ...config,
    };
    
    // Update cache TTL based on config
    this.cache.options.stdTTL = this.config.cacheDuration;
    
    if (this.config.siteUrl) {
      this.ready = true;
      logger.info(`WordPress service configured with site: ${this.config.siteUrl}`);
    } else {
      this.ready = false;
      logger.warn('WordPress service configuration missing site URL');
    }
  }

  /**
   * Get the current WordPress configuration
   */
  getConfig(): WordPressConfig {
    return { ...this.config };
  }

  /**
   * Get posts from WordPress
   */
  async getPosts(options: {
    page?: number;
    perPage?: number;
    search?: string;
    categories?: number[];
    tags?: number[];
    embed?: boolean;
  }): Promise<WordPressPost[]> {
    this.checkReady();
    
    const {
      page = 1,
      perPage = 10,
      search = '',
      categories = [],
      tags = [],
      embed = false,
    } = options;
    
    const cacheKey = `posts:${page}:${perPage}:${search}:${categories.join(',')}:${tags.join(',')}:${embed}`;
    const cachedData = this.cache.get<WordPressPost[]>(cacheKey);
    
    if (cachedData) {
      return cachedData;
    }
    
    try {
      const params: Record<string, any> = {
        page,
        per_page: perPage,
        _embed: embed ? 1 : 0,
      };
      
      if (search) params.search = search;
      if (categories.length > 0) params.categories = categories.join(',');
      if (tags.length > 0) params.tags = tags.join(',');
      
      const response = await axios.get<WordPressPost[]>(
        `${this.config.siteUrl}${this.config.apiPath}/posts`,
        { params }
      );
      
      this.cache.set(cacheKey, response.data, this.config.cacheDuration);
      this.lastSyncTime = new Date();
      return response.data;
    } catch (error) {
      logger.error('Error fetching WordPress posts:', error);
      throw new Error('Failed to fetch posts from WordPress');
    }
  }

  /**
   * Get a single post by slug
   */
  async getPostBySlug(slug: string, embed: boolean = true): Promise<WordPressPost | null> {
    this.checkReady();
    
    const cacheKey = `post:${slug}:${embed}`;
    const cachedData = this.cache.get<WordPressPost>(cacheKey);
    
    if (cachedData) {
      return cachedData;
    }
    
    try {
      const params: Record<string, any> = {
        slug,
        _embed: embed ? 1 : 0,
      };
      
      const response = await axios.get<WordPressPost[]>(
        `${this.config.siteUrl}${this.config.apiPath}/posts`,
        { params }
      );
      
      if (response.data.length === 0) {
        return null;
      }
      
      const post = response.data[0];
      this.cache.set(cacheKey, post, this.config.cacheDuration);
      return post;
    } catch (error) {
      logger.error(`Error fetching WordPress post by slug ${slug}:`, error);
      return null;
    }
  }

  /**
   * Get a single page by slug
   */
  async getPageBySlug(slug: string, embed: boolean = true): Promise<WordPressPost | null> {
    this.checkReady();
    
    const cacheKey = `page:${slug}:${embed}`;
    const cachedData = this.cache.get<WordPressPost>(cacheKey);
    
    if (cachedData) {
      return cachedData;
    }
    
    try {
      const params: Record<string, any> = {
        slug,
        _embed: embed ? 1 : 0,
      };
      
      const response = await axios.get<WordPressPost[]>(
        `${this.config.siteUrl}${this.config.apiPath}/pages`,
        { params }
      );
      
      if (response.data.length === 0) {
        return null;
      }
      
      const page = response.data[0];
      this.cache.set(cacheKey, page, this.config.cacheDuration);
      return page;
    } catch (error) {
      logger.error(`Error fetching WordPress page by slug ${slug}:`, error);
      return null;
    }
  }

  /**
   * Get categories from WordPress
   */
  async getCategories(): Promise<WordPressCategoryTag[]> {
    this.checkReady();
    
    const cacheKey = 'categories';
    const cachedData = this.cache.get<WordPressCategoryTag[]>(cacheKey);
    
    if (cachedData) {
      return cachedData;
    }
    
    try {
      const response = await axios.get<WordPressCategoryTag[]>(
        `${this.config.siteUrl}${this.config.apiPath}/categories`,
        { params: { per_page: 100 } }
      );
      
      this.cache.set(cacheKey, response.data, this.config.cacheDuration);
      return response.data;
    } catch (error) {
      logger.error('Error fetching WordPress categories:', error);
      return [];
    }
  }

  /**
   * Get tags from WordPress
   */
  async getTags(): Promise<WordPressCategoryTag[]> {
    this.checkReady();
    
    const cacheKey = 'tags';
    const cachedData = this.cache.get<WordPressCategoryTag[]>(cacheKey);
    
    if (cachedData) {
      return cachedData;
    }
    
    try {
      const response = await axios.get<WordPressCategoryTag[]>(
        `${this.config.siteUrl}${this.config.apiPath}/tags`,
        { params: { per_page: 100 } }
      );
      
      this.cache.set(cacheKey, response.data, this.config.cacheDuration);
      return response.data;
    } catch (error) {
      logger.error('Error fetching WordPress tags:', error);
      return [];
    }
  }

  /**
   * Clear the WordPress content cache
   */
  clearCache(): void {
    this.cache.flushAll();
    logger.info('WordPress content cache cleared');
  }

  /**
   * Sanitize WordPress content to work with the OurCasts site styling
   */
  sanitizeContent(content: string): string {
    // This function can be extended with more sophisticated content transformations
    // For now, we'll just do some basic transformations
    
    // Replace WordPress image paths with full URLs if they're relative
    content = content.replace(
      /src="\/wp-content/g,
      `src="${this.config.siteUrl}/wp-content`
    );
    
    // Replace WordPress-specific classes with appropriate OurCasts classes
    content = content.replace(
      /class="wp-block-image/g,
      'class="my-6 w-full rounded-lg overflow-hidden'
    );
    
    content = content.replace(
      /class="wp-block-heading/g,
      'class="text-xl font-semibold mt-6 mb-2'
    );
    
    return content;
  }

  /**
   * Extract featured image from WordPress post
   */
  extractFeaturedImage(post: WordPressPost): string | null {
    if (!post._embedded || !post._embedded['wp:featuredmedia'] || !post._embedded['wp:featuredmedia'][0]) {
      return null;
    }
    
    const media = post._embedded['wp:featuredmedia'][0];
    return media.source_url || null;
  }

  /**
   * Synchronize content from WordPress (force refresh)
   */
  async syncContent(): Promise<{ success: boolean; message: string }> {
    try {
      this.clearCache();
      
      // Fetch core content types to warm the cache
      await this.getPosts({ perPage: 5, embed: true });
      await this.getCategories();
      
      this.lastSyncTime = new Date();
      
      return {
        success: true,
        message: 'WordPress content synchronized successfully',
      };
    } catch (error) {
      logger.error('Error synchronizing WordPress content:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get estimated cache size in kilobytes
   */
  getCacheSize(): number {
    const keys = this.cache.keys();
    let totalSize = 0;
    
    for (const key of keys) {
      const value = this.cache.get(key);
      if (value) {
        // Rough estimate of size in bytes (JSON.stringify is not perfect but gives an approximation)
        const bytes = JSON.stringify(value).length;
        totalSize += bytes;
      }
    }
    
    // Convert bytes to kilobytes
    return Math.round(totalSize / 1024);
  }

  /**
   * Get the last time content was synced
   */
  getLastSyncTime(): Date | null {
    return this.lastSyncTime;
  }

  /**
   * Check if the service is ready to use
   */
  private checkReady(): void {
    if (!this.ready) {
      throw new Error('WordPress service is not configured properly');
    }
  }
}

// Export a singleton instance
export const wordpressService = new WordPressService();