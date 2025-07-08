import axios from 'axios';
import NodeCache from 'node-cache';
import { db } from '../db';
import { eq } from 'drizzle-orm';
import { wordpressConfigs } from '@shared/schema';
import { logger } from '../utils/logger';

interface WordPressConfig {
  url: string;
  apiPath: string;
  cacheTTL: number;
  enableCaching: boolean;
  featuredImageSize: string;
  excludedCategories: string;
}

interface WordPressPost {
  id: number;
  slug: string;
  title: { rendered: string };
  excerpt: { rendered: string };
  content: { rendered: string };
  date: string;
  modified: string;
  featured_media: number;
  _embedded?: {
    author?: Array<{
      name: string;
      avatar_urls?: Record<string, string>;
    }>;
    'wp:featuredmedia'?: Array<{
      media_details?: { 
        sizes?: Record<string, { source_url: string }>
      };
      source_url?: string;
    }>;
  };
  categories?: number[];
  tags?: number[];
}

interface WordPressCategory {
  id: number;
  name: string;
  slug: string;
  count: number;
  parent: number;
  description: string;
}

interface WordPressTag {
  id: number;
  name: string;
  slug: string;
  count: number;
}

interface WordPressPage {
  id: number;
  slug: string;
  title: { rendered: string };
  content: { rendered: string };
  date: string;
  modified: string;
  featured_media: number;
  _embedded?: {
    author?: Array<{
      name: string;
      avatar_urls?: Record<string, string>;
    }>;
    'wp:featuredmedia'?: Array<{
      media_details?: { 
        sizes?: Record<string, { source_url: string }>
      };
      source_url?: string;
    }>;
  };
}

class WordPressService {
  private cache: NodeCache;
  private defaultConfig: WordPressConfig = {
    url: '',
    apiPath: '/wp-json/wp/v2',
    cacheTTL: 3600,
    enableCaching: true,
    featuredImageSize: 'large',
    excludedCategories: '',
  };

  constructor() {
    // Create cache instance with TTL of 1 hour by default
    this.cache = new NodeCache({ stdTTL: 3600 });
    logger.info('WordPress service initialized');
  }

  async getConfig(): Promise<WordPressConfig> {
    try {
      const configs = await db.select().from(wordpressConfigs).where(eq(wordpressConfigs.id, 1));
      if (configs.length > 0) {
        return {
          url: configs[0].url || this.defaultConfig.url,
          apiPath: configs[0].apiPath || this.defaultConfig.apiPath,
          cacheTTL: configs[0].cacheTTL || this.defaultConfig.cacheTTL,
          enableCaching: configs[0].enableCaching !== false,
          featuredImageSize: configs[0].featuredImageSize || this.defaultConfig.featuredImageSize,
          excludedCategories: configs[0].excludedCategories || this.defaultConfig.excludedCategories,
        };
      }
      
      // If no config exists, create the default one
      await this.saveConfig(this.defaultConfig);
      return this.defaultConfig;
    } catch (error) {
      logger.error('Error getting WordPress config:', error);
      return this.defaultConfig;
    }
  }

  async saveConfig(config: WordPressConfig): Promise<void> {
    try {
      const existingConfigs = await db.select().from(wordpressConfigs);
      
      if (existingConfigs.length > 0) {
        await db.update(wordpressConfigs)
          .set({
            url: config.url,
            apiPath: config.apiPath,
            cacheTTL: config.cacheTTL,
            enableCaching: config.enableCaching,
            featuredImageSize: config.featuredImageSize,
            excludedCategories: config.excludedCategories,
          })
          .where(eq(wordpressConfigs.id, 1));
      } else {
        await db.insert(wordpressConfigs).values({
          id: 1,
          url: config.url,
          apiPath: config.apiPath,
          cacheTTL: config.cacheTTL,
          enableCaching: config.enableCaching,
          featuredImageSize: config.featuredImageSize,
          excludedCategories: config.excludedCategories,
        });
      }
      
      // Update cache TTL
      this.cache.options.stdTTL = config.cacheTTL;
      this.cache.flushAll();
      
      logger.info('WordPress config saved successfully');
    } catch (error) {
      logger.error('Error saving WordPress config:', error);
      throw new Error('Failed to save WordPress configuration');
    }
  }

  async testConnection(url: string): Promise<{ success: boolean; message: string }> {
    try {
      const apiUrl = `${url.replace(/\/$/, '')}/wp-json/wp/v2`;
      const response = await axios.get(apiUrl);
      
      if (response.status === 200) {
        return { 
          success: true, 
          message: 'Successfully connected to WordPress API' 
        };
      }
      
      return { 
        success: false, 
        message: 'Connection established, but the response was unexpected' 
      };
    } catch (error) {
      logger.error('Error testing WordPress connection:', error);
      let message = 'Failed to connect to WordPress API';
      
      if (axios.isAxiosError(error)) {
        if (error.code === 'ENOTFOUND') {
          message = 'Could not resolve the WordPress site URL';
        } else if (error.code === 'ECONNREFUSED') {
          message = 'Connection refused. Please check the URL and try again';
        } else if (error.response?.status === 404) {
          message = 'WordPress API not found at this URL. Check if the site has the REST API enabled';
        }
      }
      
      return { success: false, message };
    }
  }

  async getPosts(options: {
    page?: number;
    perPage?: number;
    search?: string;
    categoryId?: number;
    tagId?: number;
  } = {}): Promise<{ posts: any[]; totalPages: number; total: number }> {
    const config = await this.getConfig();
    
    if (!config.url) {
      return { posts: [], totalPages: 0, total: 0 };
    }
    
    const {
      page = 1,
      perPage = 10,
      search = '',
      categoryId,
      tagId,
    } = options;
    
    const cacheKey = `posts_${page}_${perPage}_${search}_${categoryId}_${tagId}`;
    
    // Check cache first
    if (config.enableCaching) {
      const cachedData = this.cache.get(cacheKey);
      if (cachedData) {
        return cachedData as { posts: any[]; totalPages: number; total: number };
      }
    }
    
    try {
      // Construct API URL
      const apiUrl = `${config.url.replace(/\/$/, '')}${config.apiPath}/posts`;
      
      // Build query parameters
      const params: Record<string, any> = {
        page,
        per_page: perPage,
        _embed: 'author,wp:featuredmedia',
      };
      
      if (search) {
        params.search = search;
      }
      
      if (categoryId) {
        params.categories = categoryId;
      }
      
      if (tagId) {
        params.tags = tagId;
      }
      
      // Handle excluded categories
      if (config.excludedCategories) {
        const excludedIds = config.excludedCategories.split(',').map(id => parseInt(id.trim(), 10));
        if (excludedIds.length > 0 && !Number.isNaN(excludedIds[0])) {
          params.categories_exclude = excludedIds.join(',');
        }
      }
      
      // Make the API request
      const response = await axios.get(apiUrl, { params });
      
      // Extract total pages and total count from headers
      const totalPages = parseInt(response.headers['x-wp-totalpages'] || '1', 10);
      const total = parseInt(response.headers['x-wp-total'] || '0', 10);
      
      // Process posts to normalize data
      const posts = response.data.map((post: WordPressPost) => {
        const featuredImage = this.getFeaturedImageUrl(post, config.featuredImageSize);
        const author = this.getAuthorInfo(post);
        
        return {
          id: post.id,
          slug: post.slug,
          title: this.decodeHtmlEntities(post.title.rendered),
          content: post.content.rendered,
          excerpt: post.excerpt.rendered,
          date: post.date,
          modified: post.modified,
          featuredImage,
          author,
          categories: post.categories || [],
          tags: post.tags || [],
        };
      });
      
      const result = { posts, totalPages, total };
      
      // Cache the result
      if (config.enableCaching) {
        this.cache.set(cacheKey, result, config.cacheTTL);
      }
      
      return result;
    } catch (error) {
      logger.error('Error fetching WordPress posts:', error);
      return { posts: [], totalPages: 0, total: 0 };
    }
  }

  async getPost(slug: string): Promise<any | null> {
    const config = await this.getConfig();
    
    if (!config.url) {
      return null;
    }
    
    const cacheKey = `post_${slug}`;
    
    // Check cache first
    if (config.enableCaching) {
      const cachedData = this.cache.get(cacheKey);
      if (cachedData) {
        return cachedData;
      }
    }
    
    try {
      // Construct API URL
      const apiUrl = `${config.url.replace(/\/$/, '')}${config.apiPath}/posts`;
      
      // Make the API request
      const response = await axios.get(apiUrl, {
        params: {
          slug,
          _embed: 'author,wp:featuredmedia',
        },
      });
      
      if (!response.data || response.data.length === 0) {
        return null;
      }
      
      const post = response.data[0] as WordPressPost;
      const featuredImage = this.getFeaturedImageUrl(post, config.featuredImageSize);
      const author = this.getAuthorInfo(post);
      
      const result = {
        id: post.id,
        slug: post.slug,
        title: this.decodeHtmlEntities(post.title.rendered),
        content: post.content.rendered,
        excerpt: post.excerpt.rendered,
        date: post.date,
        modified: post.modified,
        featuredImage,
        author,
        categories: post.categories || [],
        tags: post.tags || [],
      };
      
      // Cache the result
      if (config.enableCaching) {
        this.cache.set(cacheKey, result, config.cacheTTL);
      }
      
      return result;
    } catch (error) {
      logger.error('Error fetching WordPress post:', error);
      return null;
    }
  }

  async getPostMeta(slug: string): Promise<{ title: string; description: string; featuredImage: string } | null> {
    const post = await this.getPost(slug);
    
    if (!post) {
      return null;
    }
    
    // Extract description from excerpt by removing HTML tags
    const description = post.excerpt.replace(/<\/?[^>]+(>|$)/g, '').trim();
    
    return {
      title: post.title,
      description: description.substring(0, 160),
      featuredImage: post.featuredImage || '',
    };
  }

  async getCategories(): Promise<any[]> {
    const config = await this.getConfig();
    
    if (!config.url) {
      return [];
    }
    
    const cacheKey = 'categories';
    
    // Check cache first
    if (config.enableCaching) {
      const cachedData = this.cache.get(cacheKey);
      if (cachedData) {
        return cachedData as any[];
      }
    }
    
    try {
      // Construct API URL
      const apiUrl = `${config.url.replace(/\/$/, '')}${config.apiPath}/categories`;
      
      // Make the API request
      const response = await axios.get(apiUrl, {
        params: {
          per_page: 100,
        },
      });
      
      const categories = response.data.map((category: WordPressCategory) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        count: category.count,
        parent: category.parent,
        description: category.description,
      }));
      
      // Cache the result
      if (config.enableCaching) {
        this.cache.set(cacheKey, categories, config.cacheTTL);
      }
      
      return categories;
    } catch (error) {
      logger.error('Error fetching WordPress categories:', error);
      return [];
    }
  }

  async getTags(): Promise<any[]> {
    const config = await this.getConfig();
    
    if (!config.url) {
      return [];
    }
    
    const cacheKey = 'tags';
    
    // Check cache first
    if (config.enableCaching) {
      const cachedData = this.cache.get(cacheKey);
      if (cachedData) {
        return cachedData as any[];
      }
    }
    
    try {
      // Construct API URL
      const apiUrl = `${config.url.replace(/\/$/, '')}${config.apiPath}/tags`;
      
      // Make the API request
      const response = await axios.get(apiUrl, {
        params: {
          per_page: 100,
        },
      });
      
      const tags = response.data.map((tag: WordPressTag) => ({
        id: tag.id,
        name: tag.name,
        slug: tag.slug,
        count: tag.count,
      }));
      
      // Cache the result
      if (config.enableCaching) {
        this.cache.set(cacheKey, tags, config.cacheTTL);
      }
      
      return tags;
    } catch (error) {
      logger.error('Error fetching WordPress tags:', error);
      return [];
    }
  }

  async getPages(): Promise<any[]> {
    const config = await this.getConfig();
    
    if (!config.url) {
      return [];
    }
    
    const cacheKey = 'pages';
    
    // Check cache first
    if (config.enableCaching) {
      const cachedData = this.cache.get(cacheKey);
      if (cachedData) {
        return cachedData as any[];
      }
    }
    
    try {
      // Construct API URL
      const apiUrl = `${config.url.replace(/\/$/, '')}${config.apiPath}/pages`;
      
      // Make the API request
      const response = await axios.get(apiUrl, {
        params: {
          per_page: 100,
          _embed: 'author,wp:featuredmedia',
        },
      });
      
      const pages = response.data.map((page: WordPressPage) => {
        const featuredImage = this.getFeaturedImageUrl(page, config.featuredImageSize);
        const author = this.getAuthorInfo(page);
        
        return {
          id: page.id,
          slug: page.slug,
          title: this.decodeHtmlEntities(page.title.rendered),
          content: page.content.rendered,
          date: page.date,
          modified: page.modified,
          featuredImage,
          author,
        };
      });
      
      // Cache the result
      if (config.enableCaching) {
        this.cache.set(cacheKey, pages, config.cacheTTL);
      }
      
      return pages;
    } catch (error) {
      logger.error('Error fetching WordPress pages:', error);
      return [];
    }
  }

  async getPage(slug: string): Promise<any | null> {
    const config = await this.getConfig();
    
    if (!config.url) {
      return null;
    }
    
    const cacheKey = `page_${slug}`;
    
    // Check cache first
    if (config.enableCaching) {
      const cachedData = this.cache.get(cacheKey);
      if (cachedData) {
        return cachedData;
      }
    }
    
    try {
      // Construct API URL
      const apiUrl = `${config.url.replace(/\/$/, '')}${config.apiPath}/pages`;
      
      // Make the API request
      const response = await axios.get(apiUrl, {
        params: {
          slug,
          _embed: 'author,wp:featuredmedia',
        },
      });
      
      if (!response.data || response.data.length === 0) {
        return null;
      }
      
      const page = response.data[0] as WordPressPage;
      const featuredImage = this.getFeaturedImageUrl(page, config.featuredImageSize);
      const author = this.getAuthorInfo(page);
      
      const result = {
        id: page.id,
        slug: page.slug,
        title: this.decodeHtmlEntities(page.title.rendered),
        content: page.content.rendered,
        date: page.date,
        modified: page.modified,
        featuredImage,
        author,
      };
      
      // Cache the result
      if (config.enableCaching) {
        this.cache.set(cacheKey, result, config.cacheTTL);
      }
      
      return result;
    } catch (error) {
      logger.error('Error fetching WordPress page:', error);
      return null;
    }
  }

  async getPageMeta(slug: string): Promise<{ title: string; description: string; featuredImage: string } | null> {
    const page = await this.getPage(slug);
    
    if (!page) {
      return null;
    }
    
    // Extract description from content by removing HTML tags and truncating
    const content = page.content.replace(/<\/?[^>]+(>|$)/g, '').trim();
    const description = content.substring(0, 160);
    
    return {
      title: page.title,
      description,
      featuredImage: page.featuredImage || '',
    };
  }

  clearCache(): void {
    this.cache.flushAll();
    logger.info('WordPress cache cleared');
  }

  private getFeaturedImageUrl(post: WordPressPost | WordPressPage, size: string = 'large'): string | null {
    if (!post._embedded || !post._embedded['wp:featuredmedia'] || post._embedded['wp:featuredmedia'].length === 0) {
      return null;
    }
    
    const media = post._embedded['wp:featuredmedia'][0];
    
    // Try to get the specified size
    if (media.media_details?.sizes && media.media_details.sizes[size]) {
      return media.media_details.sizes[size].source_url;
    }
    
    // Fallback to the full URL
    return media.source_url || null;
  }

  private getAuthorInfo(post: WordPressPost | WordPressPage): { name: string; avatar: string } | null {
    if (!post._embedded || !post._embedded.author || post._embedded.author.length === 0) {
      return null;
    }
    
    const author = post._embedded.author[0];
    
    return {
      name: author.name,
      avatar: author.avatar_urls ? author.avatar_urls['96'] : '',
    };
  }

  private decodeHtmlEntities(input: string): string {
    const doc = new DOMParser().parseFromString(input, 'text/html');
    return doc.documentElement.textContent || input;
  }
}

export const wordpressService = new WordPressService();