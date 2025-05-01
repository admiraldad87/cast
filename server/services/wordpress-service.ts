/**
 * WordPress Integration Service
 * 
 * This service handles fetching and processing content from a WordPress site
 * while maintaining our application's templating and styling.
 */

import axios from 'axios';
import { parse } from 'node-html-parser';
import { z } from 'zod';
import { logger } from '../utils/logger';

// Define schema for WordPress content configuration
export const WordPressConfigSchema = z.object({
  siteUrl: z.string().url(),
  apiPath: z.string().default('/wp-json/wp/v2'),
  contentTypes: z.array(z.string()).default(['posts', 'pages']),
  categories: z.array(z.number()).optional(),
  tags: z.array(z.number()).optional(),
  customEndpoints: z.array(z.string()).optional(),
  cacheDuration: z.number().default(300), // 5 minutes in seconds
});

export type WordPressConfig = z.infer<typeof WordPressConfigSchema>;

// Define the WordPress post interface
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
  categories: number[];
  tags: number[];
  acf?: Record<string, any>; // For Advanced Custom Fields
  _embedded?: {
    author?: Array<{
      id: number;
      name: string;
      avatar_urls?: Record<string, string>;
    }>;
    'wp:featuredmedia'?: Array<{
      id: number;
      source_url: string;
      alt_text: string;
    }>;
  };
}

// Define the WordPress page interface
export interface WordPressPage extends Omit<WordPressPost, 'categories' | 'tags'> {
  parent: number;
  template: string;
}

// Cache implementation
interface CacheItem<T> {
  data: T;
  expiry: number;
}

class WordPressService {
  private config: WordPressConfig;
  private cache: Map<string, CacheItem<any>> = new Map();
  private isConfigured: boolean = false;
  private lastSyncTime: Date | null = null;

  constructor() {
    // Default configuration
    this.config = {
      siteUrl: '',
      apiPath: '/wp-json/wp/v2',
      contentTypes: ['posts', 'pages'],
      cacheDuration: 300
    };
  }

  /**
   * Configure the WordPress service
   */
  configure(config: Partial<WordPressConfig>): void {
    try {
      const validatedConfig = WordPressConfigSchema.parse({
        ...this.config,
        ...config
      });
      
      this.config = validatedConfig;
      this.isConfigured = true;
      logger.info(`WordPress service configured with site: ${this.config.siteUrl}`);
    } catch (error) {
      logger.error('Invalid WordPress configuration:', error);
      throw new Error('Invalid WordPress configuration');
    }
  }

  /**
   * Check if the service is properly configured
   */
  private checkConfigured(): void {
    if (!this.isConfigured || !this.config.siteUrl) {
      throw new Error('WordPress service not configured. Call configure() first.');
    }
  }

  /**
   * Set cache for a specific key
   */
  private setCacheItem<T>(key: string, data: T): void {
    const expiry = Date.now() + (this.config.cacheDuration * 1000);
    this.cache.set(key, { data, expiry });
  }

  /**
   * Get cache for a specific key if valid
   */
  private getCacheItem<T>(key: string): T | null {
    const item = this.cache.get(key);
    if (!item) return null;
    
    if (Date.now() > item.expiry) {
      this.cache.delete(key);
      return null;
    }
    
    return item.data as T;
  }

  /**
   * Fetch posts from WordPress
   */
  async getPosts(options: {
    page?: number;
    perPage?: number;
    search?: string;
    categories?: number[];
    tags?: number[];
    embed?: boolean;
  } = {}): Promise<WordPressPost[]> {
    this.checkConfigured();

    const {
      page = 1,
      perPage = 10,
      search = '',
      categories = [],
      tags = [],
      embed = true
    } = options;

    const cacheKey = `posts-${page}-${perPage}-${search}-${categories.join(',')}-${tags.join(',')}-${embed}`;
    const cached = this.getCacheItem<WordPressPost[]>(cacheKey);
    if (cached) return cached;

    try {
      const params = new URLSearchParams({
        page: page.toString(),
        per_page: perPage.toString(),
      });

      if (search) params.append('search', search);
      if (categories.length) params.append('categories', categories.join(','));
      if (tags.length) params.append('tags', tags.join(','));
      if (embed) params.append('_embed', 'true');

      const url = `${this.config.siteUrl}${this.config.apiPath}/posts?${params.toString()}`;
      logger.debug(`Fetching WordPress posts from: ${url}`);
      
      const response = await axios.get<WordPressPost[]>(url);
      this.setCacheItem(cacheKey, response.data);
      
      return response.data;
    } catch (error) {
      logger.error('Error fetching WordPress posts:', error);
      throw new Error('Failed to fetch posts from WordPress');
    }
  }

  /**
   * Fetch a single post by slug
   */
  async getPostBySlug(slug: string, embed: boolean = true): Promise<WordPressPost | null> {
    this.checkConfigured();

    const cacheKey = `post-${slug}-${embed}`;
    const cached = this.getCacheItem<WordPressPost | null>(cacheKey);
    if (cached !== null) return cached;

    try {
      const params = new URLSearchParams({ slug });
      if (embed) params.append('_embed', 'true');

      const url = `${this.config.siteUrl}${this.config.apiPath}/posts?${params.toString()}`;
      const response = await axios.get<WordPressPost[]>(url);
      
      const post = response.data.length > 0 ? response.data[0] : null;
      this.setCacheItem(cacheKey, post);
      
      return post;
    } catch (error) {
      logger.error(`Error fetching WordPress post by slug ${slug}:`, error);
      throw new Error(`Failed to fetch post with slug: ${slug}`);
    }
  }

  /**
   * Fetch a page by slug
   */
  async getPageBySlug(slug: string, embed: boolean = true): Promise<WordPressPage | null> {
    this.checkConfigured();

    const cacheKey = `page-${slug}-${embed}`;
    const cached = this.getCacheItem<WordPressPage | null>(cacheKey);
    if (cached !== null) return cached;

    try {
      const params = new URLSearchParams({ slug });
      if (embed) params.append('_embed', 'true');

      const url = `${this.config.siteUrl}${this.config.apiPath}/pages?${params.toString()}`;
      const response = await axios.get<WordPressPage[]>(url);
      
      const page = response.data.length > 0 ? response.data[0] : null;
      this.setCacheItem(cacheKey, page);
      
      return page;
    } catch (error) {
      logger.error(`Error fetching WordPress page by slug ${slug}:`, error);
      throw new Error(`Failed to fetch page with slug: ${slug}`);
    }
  }

  /**
   * Get WordPress categories
   */
  async getCategories(): Promise<any[]> {
    this.checkConfigured();

    const cacheKey = 'categories';
    const cached = this.getCacheItem<any[]>(cacheKey);
    if (cached) return cached;

    try {
      const url = `${this.config.siteUrl}${this.config.apiPath}/categories`;
      const response = await axios.get<any[]>(url);
      
      this.setCacheItem(cacheKey, response.data);
      return response.data;
    } catch (error) {
      logger.error('Error fetching WordPress categories:', error);
      throw new Error('Failed to fetch categories from WordPress');
    }
  }

  /**
   * Sanitize WordPress HTML content to fit our application styling
   */
  sanitizeContent(html: string): string {
    try {
      const root = parse(html);
      
      // Process images to ensure they have proper classes and loading attributes
      root.querySelectorAll('img').forEach(img => {
        img.setAttribute('class', 'wp-content-image max-w-full h-auto rounded-md');
        img.setAttribute('loading', 'lazy');
      });
      
      // Process links to open external ones in new tabs
      root.querySelectorAll('a').forEach(a => {
        const href = a.getAttribute('href') || '';
        if (href.startsWith('http') && !href.includes(this.config.siteUrl)) {
          a.setAttribute('target', '_blank');
          a.setAttribute('rel', 'noopener noreferrer');
        }
      });
      
      // Add responsive classes to tables
      root.querySelectorAll('table').forEach(table => {
        table.setAttribute('class', 'wp-table w-full overflow-x-auto my-4');
      });
      
      // Format WordPress captions
      root.querySelectorAll('.wp-caption').forEach(caption => {
        caption.setAttribute('class', 'wp-caption text-center text-sm text-gray-600 mt-1 mb-4');
      });
      
      // Add styling to blockquotes
      root.querySelectorAll('blockquote').forEach(quote => {
        quote.setAttribute('class', 'border-l-4 border-primary pl-4 italic my-4');
      });
      
      return root.toString();
    } catch (error) {
      logger.error('Error sanitizing WordPress content:', error);
      return html; // Return original if parsing fails
    }
  }

  /**
   * Extract the main featured image from a WordPress post or page
   */
  extractFeaturedImage(content: WordPressPost | WordPressPage): { url: string; alt: string } | null {
    if (!content._embedded || !content._embedded['wp:featuredmedia']?.[0]) {
      return null;
    }

    const media = content._embedded['wp:featuredmedia'][0];
    return {
      url: media.source_url,
      alt: media.alt_text || content.title.rendered
    };
  }

  /**
   * Handle WordPress shortcodes (can be extended for custom shortcodes)
   */
  processShortcodes(content: string): string {
    // Process basic gallery shortcode
    content = content.replace(/\[gallery.*?\]/g, '<div class="wp-gallery grid grid-cols-2 md:grid-cols-3 gap-4 my-6">Gallery content</div>');
    
    // Process other shortcodes as needed
    
    return content;
  }

  /**
   * Get the current WordPress configuration
   */
  getConfig(): WordPressConfig {
    return {
      wordpressUrl: this.config.siteUrl || '',
      apiKey: '', // Don't expose API key in regular get
      postsPerPage: 10,
      cacheTime: this.config.cacheDuration || 300,
      useLocalImages: false,
      embedContent: true
    };
  }

  /**
   * Clear the WordPress content cache
   */
  clearCache(): number {
    const cacheSize = this.cache.size;
    this.cache.clear();
    logger.info(`Cleared WordPress cache (${cacheSize} items)`);
    return cacheSize;
  }

  /**
   * Get estimated cache size in bytes
   */
  getCacheSize(): number {
    // Rough estimate based on typical post/page size
    let totalSize = 0;
    
    this.cache.forEach((item) => {
      // Rough estimate:
      // - If it's a post array, each post is about 10KB
      // - If it's a single post, it's about 20KB with content
      // - Category lists are about 5KB
      if (Array.isArray(item.data)) {
        if (item.data.length > 0 && 'content' in item.data[0]) {
          // Looks like post array
          totalSize += item.data.length * 10 * 1024;
        } else {
          // Probably category array
          totalSize += 5 * 1024;
        }
      } else if (item.data && typeof item.data === 'object') {
        // Single post
        totalSize += 20 * 1024;
      }
    });
    
    return totalSize;
  }

  /**
   * Get the last sync time
   */
  getLastSyncTime(): Date | null {
    return this.lastSyncTime;
  }
  
  /**
   * Set the last sync time
   */
  setLastSyncTime(time: Date): void {
    this.lastSyncTime = time;
  }
}

// Export a singleton instance
export const wordpressService = new WordPressService();