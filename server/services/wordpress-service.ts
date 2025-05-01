import fetch from 'node-fetch';
import NodeCache from 'node-cache';

// Simple logger implementation since the imported one isn't available
const logger = {
  info: (message: string, ...args: any[]) => console.log(`[INFO] WordPress: ${message}`, ...args),
  error: (message: string, ...args: any[]) => console.error(`[ERROR] WordPress: ${message}`, ...args),
  debug: (message: string, ...args: any[]) => console.debug(`[DEBUG] WordPress: ${message}`, ...args)
};

// Define types for WordPress data
export interface WordPressPost {
  id: number;
  title: {
    rendered: string;
  };
  slug: string;
  date: string;
  modified: string;
  content: {
    rendered: string;
  };
  excerpt: {
    rendered: string;
  };
  featured_media: number;
  author: number;
  categories: number[];
  tags: number[];
  _embedded?: {
    author?: Array<{
      id: number;
      name: string;
      avatar_urls?: {
        [key: string]: string;
      };
    }>;
    'wp:featuredmedia'?: Array<{
      source_url: string;
      media_details?: {
        sizes?: {
          [key: string]: {
            source_url: string;
          };
        };
      };
    }>;
  };
}

export interface WordPressCategory {
  id: number;
  name: string;
  slug: string;
  count: number;
}

export interface WordPressTag {
  id: number;
  name: string;
  slug: string;
  count: number;
}

export interface WordPressAuthor {
  id: number;
  name: string;
  slug: string;
  avatar_urls: {
    [key: string]: string;
  };
}

export interface WordPressConfig {
  url: string;
  apiPath: string;
  cacheTTL: number;
  enableCaching: boolean;
  featuredImageSize: string;
  excludedCategories: string;
}

// Default WordPress configuration
const DEFAULT_CONFIG: WordPressConfig = {
  url: '',
  apiPath: '/wp-json/wp/v2',
  cacheTTL: 3600, // 1 hour in seconds
  enableCaching: true,
  featuredImageSize: 'large',
  excludedCategories: '',
};

// Singleton pattern for WordPress Service
class WordPressService {
  private static instance: WordPressService;
  private cache: NodeCache;
  private config: WordPressConfig;
  private lastCacheClear: Date | null = null;

  private constructor() {
    this.config = { ...DEFAULT_CONFIG };
    this.cache = new NodeCache({
      stdTTL: this.config.cacheTTL,
      checkperiod: 120, // Check for expired keys every 2 minutes
      useClones: false,
    });

    // Log cache events
    this.cache.on('expired', (key) => {
      logger.info(`Cache item expired: ${key}`);
    });

    this.cache.on('set', (key) => {
      logger.debug(`Cache item set: ${key}`);
    });

    this.cache.on('del', (key) => {
      logger.debug(`Cache item deleted: ${key}`);
    });
  }

  public static getInstance(): WordPressService {
    if (!WordPressService.instance) {
      WordPressService.instance = new WordPressService();
    }
    return WordPressService.instance;
  }

  // Configuration management
  public getConfig(): WordPressConfig {
    return { ...this.config };
  }

  public async setConfig(newConfig: Partial<WordPressConfig>): Promise<WordPressConfig> {
    this.config = { ...this.config, ...newConfig };
    
    // Update cache TTL if it has changed
    if (newConfig.cacheTTL && newConfig.cacheTTL !== this.cache.options.stdTTL) {
      this.cache.options.stdTTL = newConfig.cacheTTL;
    }
    
    // If caching is disabled, clear the cache
    if (newConfig.enableCaching === false) {
      this.clearCache();
    }
    
    return this.getConfig();
  }

  // Test the WordPress connection
  public async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      if (!this.config.url) {
        return { success: false, message: 'WordPress URL is not configured' };
      }

      const response = await fetch(`${this.config.url}${this.config.apiPath}/posts?per_page=1`);
      
      if (!response.ok) {
        const errorText = await response.text();
        logger.error(`WordPress connection test failed: ${errorText}`);
        return { 
          success: false, 
          message: `Connection failed with status ${response.status}: ${errorText}` 
        };
      }
      
      return { success: true, message: 'Connection successful' };
    } catch (error) {
      logger.error('WordPress connection test error:', error);
      return { 
        success: false, 
        message: `Connection error: ${error instanceof Error ? error.message : String(error)}` 
      };
    }
  }

  // Cache management
  public clearCache(): number {
    const keysDeleted = this.cache.flushAll();
    this.lastCacheClear = new Date();
    logger.info(`Cleared WordPress cache, ${keysDeleted} items removed`);
    return keysDeleted;
  }

  public getCacheStats() {
    const stats = this.cache.getStats();
    const keys = this.cache.keys();
    
    const postKeys = keys.filter(k => k.startsWith('post:'));
    const pageKeys = keys.filter(k => k.startsWith('page:'));
    
    let totalSize = 0;
    for (const key of keys) {
      const item = this.cache.get(key);
      // Approximate size calculation based on JSON stringification
      if (item) {
        totalSize += JSON.stringify(item).length;
      }
    }
    
    // Convert size to human-readable format
    const formatSize = (bytes: number): string => {
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };
    
    return {
      posts: postKeys.length,
      pages: pageKeys.length,
      total: keys.length,
      hits: stats.hits,
      misses: stats.misses,
      size: formatSize(totalSize),
      ttl: this.config.cacheTTL,
      lastClear: this.lastCacheClear,
    };
  }

  // Fetch WordPress content
  private async fetchFromWordPress<T>(endpoint: string, params: Record<string, string> = {}): Promise<T> {
    if (!this.config.url) {
      throw new Error('WordPress URL is not configured');
    }

    const queryParams = new URLSearchParams(params).toString();
    const url = `${this.config.url}${this.config.apiPath}${endpoint}${queryParams ? `?${queryParams}` : ''}`;
    
    logger.debug(`Fetching from WordPress: ${url}`);
    
    const response = await fetch(url);
    
    if (!response.ok) {
      const errorText = await response.text();
      logger.error(`WordPress API error (${response.status}): ${errorText}`);
      throw new Error(`WordPress API error: ${response.status} ${response.statusText}`);
    }
    
    return response.json() as Promise<T>;
  }

  // Transform WordPress post to a simpler format
  private transformPost(post: WordPressPost): any {
    // Extract featured image URL based on configured size
    let featuredImage = null;
    if (post._embedded?.['wp:featuredmedia']?.[0]) {
      const media = post._embedded['wp:featuredmedia'][0];
      if (this.config.featuredImageSize && 
          media.media_details?.sizes?.[this.config.featuredImageSize]) {
        featuredImage = media.media_details.sizes[this.config.featuredImageSize].source_url;
      } else {
        featuredImage = media.source_url;
      }
    }
    
    // Extract author information
    let author = null;
    if (post._embedded?.author?.[0]) {
      const wpAuthor = post._embedded.author[0];
      let avatar = null;
      if (wpAuthor.avatar_urls) {
        // Get the largest avatar
        const sizes = Object.keys(wpAuthor.avatar_urls).map(Number).sort((a, b) => b - a);
        if (sizes.length > 0) {
          avatar = wpAuthor.avatar_urls[sizes[0].toString()];
        }
      }
      
      author = {
        id: wpAuthor.id,
        name: wpAuthor.name,
        avatar
      };
    }
    
    return {
      id: post.id,
      title: post.title.rendered,
      slug: post.slug,
      date: post.date,
      modified: post.modified,
      content: post.content.rendered,
      excerpt: post.excerpt.rendered,
      featuredImage,
      author,
      categories: post.categories,
      tags: post.tags
    };
  }

  // Public API methods
  public async getPosts(page = 1, perPage = 10, categories: number[] = [], tags: number[] = [], search = ''): Promise<any> {
    const cacheKey = `posts:${page}:${perPage}:${categories.join(',')}:${tags.join(',')}:${search}`;
    
    if (this.config.enableCaching) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        logger.debug(`Cache hit for ${cacheKey}`);
        return cached;
      }
    }
    
    // Build query parameters
    const params: Record<string, string> = {
      page: page.toString(),
      per_page: perPage.toString(),
      _embed: 'true', // Include embedded resources like featured images and authors
    };
    
    if (categories.length > 0) {
      params.categories = categories.join(',');
    }
    
    if (tags.length > 0) {
      params.tags = tags.join(',');
    }
    
    if (search) {
      params.search = search;
    }
    
    // Exclude categories if configured
    if (this.config.excludedCategories) {
      params.categories_exclude = this.config.excludedCategories;
    }
    
    try {
      const response = await fetch(`${this.config.url}${this.config.apiPath}/posts?${new URLSearchParams(params)}`);
      
      if (!response.ok) {
        throw new Error(`WordPress API error: ${response.status} ${response.statusText}`);
      }
      
      const wpPosts = await response.json() as WordPressPost[];
      const totalPosts = parseInt(response.headers.get('X-WP-Total') || '0', 10);
      const totalPages = parseInt(response.headers.get('X-WP-TotalPages') || '0', 10);
      
      const transformedPosts = wpPosts.map(post => this.transformPost(post));
      
      const result = {
        posts: transformedPosts,
        total: totalPosts,
        page,
        perPage,
        totalPages
      };
      
      if (this.config.enableCaching) {
        this.cache.set(cacheKey, result);
      }
      
      return result;
    } catch (error) {
      logger.error('Error fetching WordPress posts:', error);
      throw error;
    }
  }

  public async getPost(slug: string): Promise<any> {
    const cacheKey = `post:${slug}`;
    
    if (this.config.enableCaching) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        logger.debug(`Cache hit for ${cacheKey}`);
        return cached;
      }
    }
    
    try {
      const params = {
        slug,
        _embed: 'true'
      };
      
      const response = await fetch(`${this.config.url}${this.config.apiPath}/posts?${new URLSearchParams(params)}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error(`Post not found: ${slug}`);
        }
        throw new Error(`WordPress API error: ${response.status} ${response.statusText}`);
      }
      
      const wpPosts = await response.json() as WordPressPost[];
      
      if (wpPosts.length === 0) {
        throw new Error(`Post not found: ${slug}`);
      }
      
      const transformedPost = this.transformPost(wpPosts[0]);
      
      if (this.config.enableCaching) {
        this.cache.set(cacheKey, transformedPost);
        this.cache.set(`post:id:${transformedPost.id}`, transformedPost);
      }
      
      return transformedPost;
    } catch (error) {
      logger.error(`Error fetching WordPress post by slug "${slug}":`, error);
      throw error;
    }
  }

  public async getPage(slug: string): Promise<any> {
    const cacheKey = `page:${slug}`;
    
    if (this.config.enableCaching) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        logger.debug(`Cache hit for ${cacheKey}`);
        return cached;
      }
    }
    
    try {
      const params = {
        slug,
        _embed: 'true'
      };
      
      const response = await fetch(`${this.config.url}${this.config.apiPath}/pages?${new URLSearchParams(params)}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error(`Page not found: ${slug}`);
        }
        throw new Error(`WordPress API error: ${response.status} ${response.statusText}`);
      }
      
      const wpPages = await response.json() as WordPressPost[];
      
      if (wpPages.length === 0) {
        throw new Error(`Page not found: ${slug}`);
      }
      
      const transformedPage = this.transformPost(wpPages[0]);
      
      if (this.config.enableCaching) {
        this.cache.set(cacheKey, transformedPage);
        this.cache.set(`page:id:${transformedPage.id}`, transformedPage);
      }
      
      return transformedPage;
    } catch (error) {
      logger.error(`Error fetching WordPress page by slug "${slug}":`, error);
      throw error;
    }
  }

  public async getCategories(): Promise<WordPressCategory[]> {
    const cacheKey = 'categories';
    
    if (this.config.enableCaching) {
      const cached = this.cache.get<WordPressCategory[]>(cacheKey);
      if (cached) {
        logger.debug(`Cache hit for ${cacheKey}`);
        return cached;
      }
    }
    
    try {
      const response = await fetch(`${this.config.url}${this.config.apiPath}/categories?per_page=100`);
      
      if (!response.ok) {
        throw new Error(`WordPress API error: ${response.status} ${response.statusText}`);
      }
      
      const categories = await response.json() as WordPressCategory[];
      
      if (this.config.enableCaching) {
        this.cache.set(cacheKey, categories);
      }
      
      return categories;
    } catch (error) {
      logger.error('Error fetching WordPress categories:', error);
      throw error;
    }
  }

  public async getTags(): Promise<WordPressTag[]> {
    const cacheKey = 'tags';
    
    if (this.config.enableCaching) {
      const cached = this.cache.get<WordPressTag[]>(cacheKey);
      if (cached) {
        logger.debug(`Cache hit for ${cacheKey}`);
        return cached;
      }
    }
    
    try {
      const response = await fetch(`${this.config.url}${this.config.apiPath}/tags?per_page=100`);
      
      if (!response.ok) {
        throw new Error(`WordPress API error: ${response.status} ${response.statusText}`);
      }
      
      const tags = await response.json() as WordPressTag[];
      
      if (this.config.enableCaching) {
        this.cache.set(cacheKey, tags);
      }
      
      return tags;
    } catch (error) {
      logger.error('Error fetching WordPress tags:', error);
      throw error;
    }
  }

  // Sync all content (useful for pre-caching)
  public async syncContent(): Promise<{ posts: number; pages: number }> {
    try {
      logger.info('Starting WordPress content sync');
      
      // Get most recent posts
      const posts = await this.getPosts(1, 20);
      
      // Get a few popular pages
      const pageSlugs = ['about', 'contact', 'privacy-policy', 'terms-of-service'];
      const pages = await Promise.allSettled(
        pageSlugs.map(slug => this.getPage(slug))
      );
      
      const successfulPages = pages.filter(p => p.status === 'fulfilled').length;
      
      logger.info(`WordPress sync complete, cached ${posts.posts.length} posts and ${successfulPages} pages`);
      
      return {
        posts: posts.posts.length,
        pages: successfulPages
      };
    } catch (error) {
      logger.error('Error syncing WordPress content:', error);
      throw error;
    }
  }
}

export default WordPressService.getInstance();