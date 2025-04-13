import redis from './redis-client';
import { and, desc, eq, or, sql } from 'drizzle-orm';
import { db } from '@db';
import { counties, creeks } from '@db/schema';

// Cache keys
const CACHE_KEY_PREFIX = 'creek_cache:';
const CREEK_SEARCH_CACHE_KEY = `${CACHE_KEY_PREFIX}search`;
const CREEK_LIST_CACHE_KEY = `${CACHE_KEY_PREFIX}list`;
const COUNTY_LIST_CACHE_KEY = `${CACHE_KEY_PREFIX}counties`;

// Cache TTL in seconds (1 hour)
const CACHE_TTL = 3600; // 60 minutes * 60 seconds

// Cache interface
interface CacheOptions {
  ttl?: number;
  forceRefresh?: boolean;
}

/**
 * Helper function to safely set cache with proper error handling
 */
async function safeSetCache(key: string, value: any, ttl?: number) {
  try {
    const valueStr = JSON.stringify(value);
    if (ttl) {
      // Using the format that works with both Redis and our MemoryCache implementation
      await redis.set(key, valueStr, 'EX', ttl);
    } else {
      await redis.set(key, valueStr);
    }
    return true;
  } catch (error) {
    console.warn(`Cache set failed for key ${key}, continuing without caching:`, error);
    return false;
  }
}

/**
 * Helper function to safely get cache with proper error handling
 */
async function safeGetCache(key: string): Promise<any | null> {
  try {
    const data = await redis.get(key);
    if (!data) return null;
    return JSON.parse(data);
  } catch (error) {
    console.warn(`Cache get failed for key ${key}, continuing without cache:`, error);
    return null;
  }
}

/**
 * Helper function to safely delete cache keys with proper error handling
 */
async function safeDeleteCache(keys: string[]): Promise<number> {
  if (keys.length === 0) return 0;
  try {
    // Handle arrays or individual keys
    if (keys.length === 1) {
      return await redis.del(keys[0]);
    }
    
    // Delete keys one by one to avoid spread operator type issues
    let deletedCount = 0;
    for (const key of keys) {
      const deleted = await redis.del(key);
      deletedCount += deleted;
    }
    return deletedCount;
  } catch (error) {
    console.warn(`Cache delete failed, continuing:`, error);
    return 0;
  }
}

/**
 * Get cached creek search results or fetch from DB if not cached
 */
export async function getCachedCreekSearch(params: {
  query?: string;
  countyId?: number;
  page: number;
  limit: number;
}, options: CacheOptions = {}) {
  const { query, countyId, page, limit } = params;
  const { ttl = CACHE_TTL, forceRefresh = false } = options;
  
  // Create cache key based on search parameters
  const cacheKey = `${CREEK_SEARCH_CACHE_KEY}:${query || ''}:${countyId || 'all'}:${page}:${limit}`;
  
  // Try to get from cache first unless force refresh is specified
  if (!forceRefresh) {
    const cachedData = await safeGetCache(cacheKey);
    if (cachedData) {
      console.log(`Cache hit for creek search: ${cacheKey}`);
      return cachedData;
    }
  }
  
  console.log(`Cache miss for creek search: ${cacheKey}`);
  
  // If not in cache or force refresh, fetch from database
  const offset = (page - 1) * limit;
  let conditions = [];
  
  // Add search conditions if search term provided
  if (query && query.trim()) {
    const searchTerm = query.trim();
    conditions.push(
      or(
        sql`${creeks.name} ILIKE ${`%${searchTerm}%`}`,
        sql`${creeks.usgsId} ILIKE ${`%${searchTerm}%`}`,
        sql`COALESCE(${creeks.description}, '') ILIKE ${`%${searchTerm}%`}`
      )
    );
  }
  
  // Add county filter if provided
  if (countyId) {
    conditions.push(eq(creeks.countyId, countyId));
  }
  
  // Apply conditions
  const whereCondition = conditions.length > 0 ? and(...conditions) : undefined;
  
  // Get results count first - needed for pagination
  const countResult = await db
    .select({ count: sql`count(${creeks.id})` })
    .from(creeks)
    .where(whereCondition || undefined);
  
  const count = Number(countResult[0]?.count || 0);
  
  // Get paginated results
  const paginatedCreeks = await db
    .select({
      creek: creeks,
      county: counties
    })
    .from(creeks)
    .leftJoin(counties, eq(creeks.countyId, counties.id))
    .where(whereCondition || undefined)
    .limit(limit)
    .offset(offset)
    .orderBy(desc(creeks.lastUpdated));
  
  // Format results
  const results = {
    creeks: paginatedCreeks.map(row => ({
      ...row.creek,
      county: row.county
    })),
    total: count,
    currentPage: page,
    totalPages: Math.ceil(count / limit),
  };
  
  // Cache the results
  await safeSetCache(cacheKey, results, ttl);
  
  return results;
}

/**
 * Get cached list of all counties or fetch from DB if not cached
 */
export async function getCachedCounties(options: CacheOptions = {}) {
  const { ttl = CACHE_TTL, forceRefresh = false } = options;
  
  // Try to get from cache first unless force refresh is specified
  if (!forceRefresh) {
    const cachedData = await safeGetCache(COUNTY_LIST_CACHE_KEY);
    if (cachedData) {
      console.log('Cache hit for counties list');
      return cachedData;
    }
  }
  
  console.log('Cache miss for counties list');
  
  // If not in cache or force refresh, fetch from database
  const allCounties = await db
    .select()
    .from(counties)
    .orderBy(counties.stateName, counties.countyName);
  
  // Cache the results
  await safeSetCache(COUNTY_LIST_CACHE_KEY, allCounties, ttl);
  
  return allCounties;
}

/**
 * Get cached creek list or fetch from DB if not cached
 */
export async function getCachedCreeks(options: CacheOptions = {}) {
  const { ttl = CACHE_TTL, forceRefresh = false } = options;
  
  // Create cache key for the full creek list
  const cacheKey = `${CREEK_LIST_CACHE_KEY}`;
  
  // Try to get from cache first unless force refresh is specified
  if (!forceRefresh) {
    const cachedData = await safeGetCache(cacheKey);
    if (cachedData) {
      console.log(`Cache hit for creeks list: ${cacheKey}`);
      return cachedData;
    }
  }
  
  console.log(`Cache miss for creeks list: ${cacheKey}`);
  
  // If not in cache or force refresh, fetch from database
  const allCreeks = await db
    .select({
      creek: creeks,
      county: counties
    })
    .from(creeks)
    .leftJoin(counties, eq(creeks.countyId, counties.id))
    .orderBy(desc(creeks.lastUpdated));
  
  // Format the results
  const results = allCreeks.map(row => ({
    ...row.creek,
    county: row.county
  }));
  
  // Cache the results
  await safeSetCache(cacheKey, results, ttl);
  
  return results;
}

/**
 * Refresh all creek related caches
 * 
 * @param {Object} options - Options for the refresh operation
 * @param {boolean} options.minimal - If true, only refresh essential keys (county list)
 */
export async function refreshAllCreekCaches(options = { minimal: false }) {
  console.log('Starting creek cache refresh job...');
  
  try {
    // Get all cache keys with the creek prefix
    const keys = await redis.keys(`${CACHE_KEY_PREFIX}*`).catch(() => []);
    
    // Delete all existing creek cache entries
    if (keys.length > 0) {
      await safeDeleteCache(keys);
      console.log(`Cleared ${keys.length} creek cache entries`);
    }
    
    // Always refresh the county list (small dataset, frequently used)
    await getCachedCounties({ forceRefresh: true });
    
    // If minimal refresh requested, skip the rest
    if (options.minimal) {
      console.log('Minimal creek cache refresh completed');
      return;
    }
    
    // Refresh default search (first page with no filters)
    // This is done on-demand in the actual code paths now
    await getCachedCreekSearch({ page: 1, limit: 10 }, { forceRefresh: true });
    
    console.log('Creek cache refresh job completed successfully');
  } catch (error) {
    console.error('Error refreshing creek caches:', error);
    throw error; // Re-throw to allow caller to handle the error
  }
}

/**
 * Get cached creek details or fetch from DB if not cached
 * This function will also refresh the creek metadata from USGS when accessed
 */
export async function getCachedCreekDetails(creekId: number, options: CacheOptions = {}) {
  const { ttl = CACHE_TTL, forceRefresh = false } = options;
  
  // Create cache key for this creek
  const cacheKey = `${CACHE_KEY_PREFIX}creek:${creekId}`;
  
  // Try to get from cache first unless force refresh is specified
  if (!forceRefresh) {
    const cachedData = await safeGetCache(cacheKey);
    if (cachedData) {
      console.log(`Cache hit for creek details: ${cacheKey}`);
      
      // Even on cache hit, refresh the metadata in the background
      // We don't await this so we can return the cached data immediately
      try {
        // Import here to avoid circular dependencies
        const { refreshCreekMetadata } = require('./creek-metadata-processor');
        refreshCreekMetadata(creekId).catch(error => {
          console.warn(`Background metadata refresh failed for creek ${creekId}:`, error);
        });
      } catch (error) {
        console.warn('Failed to import refreshCreekMetadata:', error);
      }
      
      return cachedData;
    }
  }
  
  console.log(`Cache miss for creek details: ${cacheKey}`);
  
  try {
    // First, refresh the creek metadata from USGS to ensure we have the latest data
    // Import here to avoid circular dependencies
    const { refreshCreekMetadata } = require('./creek-metadata-processor');
    await refreshCreekMetadata(creekId);
    console.log(`Refreshed metadata for creek ${creekId} from USGS API`);
  } catch (error) {
    console.warn(`Failed to refresh metadata for creek ${creekId}:`, error);
    // Continue execution to at least return the database data
  }
  
  // After metadata refresh, fetch from database to get the updated record
  const [creek] = await db
    .select()
    .from(creeks)
    .leftJoin(counties, eq(creeks.countyId, counties.id))
    .where(eq(creeks.id, creekId));
  
  if (!creek) {
    return null;
  }
  
  // Format the results
  const results = {
    ...creek.creeks,
    county: creek.counties
  };
  
  // Cache the results
  await safeSetCache(cacheKey, results, ttl);
  
  return results;
}

/**
 * Initialize creek caching - called on application startup
 * We now use a lazier initialization approach to improve startup time
 */
export async function initializeCreekCache() {
  try {
    // Only initialize the county list cache at startup
    // This is a small dataset that's frequently used
    await getCachedCounties({ forceRefresh: false });
    
    // Skip refreshing all other creek caches until specifically requested
    // This significantly improves application startup time
    console.log('Creek cache initialized with lazy loading strategy');
    return true;
  } catch (error) {
    console.error('Error initializing creek cache:', error);
    console.log('Creek cache will function with direct database access');
    return false;
  }
}