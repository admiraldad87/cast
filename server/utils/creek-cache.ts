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
const CACHE_TTL = 3600;

// Cache interface
interface CacheOptions {
  ttl?: number;
  forceRefresh?: boolean;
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
    const cachedData = await redis.get(cacheKey);
    if (cachedData) {
      console.log(`Cache hit for creek search: ${cacheKey}`);
      return JSON.parse(cachedData);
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
  await redis.set(cacheKey, JSON.stringify(results), 'EX', ttl);
  
  return results;
}

/**
 * Get cached list of all counties or fetch from DB if not cached
 */
export async function getCachedCounties(options: CacheOptions = {}) {
  const { ttl = CACHE_TTL, forceRefresh = false } = options;
  
  // Try to get from cache first unless force refresh is specified
  if (!forceRefresh) {
    const cachedData = await redis.get(COUNTY_LIST_CACHE_KEY);
    if (cachedData) {
      console.log('Cache hit for counties list');
      return JSON.parse(cachedData);
    }
  }
  
  console.log('Cache miss for counties list');
  
  // If not in cache or force refresh, fetch from database
  const allCounties = await db
    .select()
    .from(counties)
    .orderBy(counties.stateName, counties.countyName);
  
  // Cache the results
  await redis.set(COUNTY_LIST_CACHE_KEY, JSON.stringify(allCounties), 'EX', ttl);
  
  return allCounties;
}

/**
 * Refresh all creek related caches
 */
export async function refreshAllCreekCaches() {
  console.log('Starting creek cache refresh job...');
  
  try {
    // Get all cache keys with the creek prefix
    const keys = await redis.keys(`${CACHE_KEY_PREFIX}*`);
    
    // Delete all existing creek cache entries
    if (keys.length > 0) {
      await redis.del(...keys);
      console.log(`Cleared ${keys.length} creek cache entries`);
    }
    
    // Initialize base caches
    // - County list
    await getCachedCounties({ forceRefresh: true });
    
    // - Default search (first page with no filters)
    await getCachedCreekSearch({ page: 1, limit: 10 }, { forceRefresh: true });
    
    // Could add more common searches here to pre-populate cache
    
    console.log('Creek cache refresh job completed successfully');
  } catch (error) {
    console.error('Error refreshing creek caches:', error);
  }
}

/**
 * Get cached creek details or fetch from DB if not cached
 */
export async function getCachedCreekDetails(creekId: number, options: CacheOptions = {}) {
  const { ttl = CACHE_TTL, forceRefresh = false } = options;
  
  // Create cache key for this creek
  const cacheKey = `${CACHE_KEY_PREFIX}creek:${creekId}`;
  
  // Try to get from cache first unless force refresh is specified
  if (!forceRefresh) {
    const cachedData = await redis.get(cacheKey);
    if (cachedData) {
      console.log(`Cache hit for creek details: ${cacheKey}`);
      return JSON.parse(cachedData);
    }
  }
  
  console.log(`Cache miss for creek details: ${cacheKey}`);
  
  // If not in cache or force refresh, fetch from database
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
  await redis.set(cacheKey, JSON.stringify(results), 'EX', ttl);
  
  return results;
}

/**
 * Initialize creek caching - called on application startup
 */
export async function initializeCreekCache() {
  try {
    // Attempt to refresh all caches
    await refreshAllCreekCaches();
    
    console.log('Creek cache initialized successfully');
  } catch (error) {
    console.error('Error initializing creek cache:', error);
  }
}