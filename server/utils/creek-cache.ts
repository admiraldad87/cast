import redis from './redis-client';
import { and, desc, eq, or, sql, inArray } from 'drizzle-orm';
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
      // Set with expiration
      await redis.setex(key, ttl, valueStr);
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
  stateCode?: string;
  countyId?: number;
  page: number;
  limit: number;
}, options: CacheOptions = {}) {
  const { query, stateCode, countyId, page, limit } = params;
  
  // Always fetch fresh data for creek searches, bypassing cache entirely
  console.log(`Fetching fresh creek search results, cache completely bypassed`);
  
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
  
  // Add state filter if provided
  if (stateCode) {
    // Join to counties table to filter by state code
    conditions.push(
      sql`${counties.stateCode} = ${stateCode.toUpperCase()}`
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
    .leftJoin(counties, eq(creeks.countyId, counties.id))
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
  
  // Format results with proper state mapping and extracted current values for consistency
  const results = {
    creeks: paginatedCreeks.map(row => {
      let currentDepth = null;
      let currentFlow = null;
      
      // Extract current depth and flow from metadata if available
      if (row.creek.metadata && typeof row.creek.metadata === 'object') {
        const metadata = row.creek.metadata as any;
        const timeSeries = metadata?.value?.timeSeries || [];
        
        // Find depth data (USGS parameter code 00065)
        const depthSeries = timeSeries.find((series: any) => 
          series?.variable?.variableCode?.[0]?.value === '00065'
        );
        
        // Find flow data (USGS parameter code 00060)
        const flowSeries = timeSeries.find((series: any) => 
          series?.variable?.variableCode?.[0]?.value === '00060'
        );
        
        if (depthSeries?.values?.[0]?.value?.[0]) {
          currentDepth = parseFloat(depthSeries.values[0].value[0].value);
        }
        
        if (flowSeries?.values?.[0]?.value?.[0]) {
          currentFlow = parseFloat(flowSeries.values[0].value[0].value);
        }
      }
      
      return {
        ...row.creek,
        currentDepth,
        currentFlow,
        // Add state field from county for URL generation compatibility
        state: row.county?.stateName || null,
        county: row.county ? {
          id: row.county.id,
          countyName: row.county.countyName,
          stateName: row.county.stateName,
          stateCode: row.county.stateCode
        } : null
      };
    }),
    total: count,
    currentPage: page,
    totalPages: Math.ceil(count / limit),
  };
  
  // Don't cache the results anymore
  return results;
}

/**
 * Get cached list of all counties or fetch from DB if not cached
 * Optionally filter by state code(s)
 * Only returns counties that have creeks associated with them
 */
export async function getCachedCounties(options: CacheOptions = {}, states?: string[]) {
  // Always fetch fresh data, completely bypassing cache
  console.log('Fetching fresh data for counties, completely bypassing cache');
  
  // Define allowed states - only OH, IN, KY, TN, PA 
  const allowedStates = ['OH', 'IN', 'KY', 'TN', 'PA'];
  
  // More detailed debugging
  console.log(`Input states parameter: ${JSON.stringify(states)}`);
  
  // If states are provided, filter by them, otherwise use allowed states
  let filterStates: string[] = allowedStates;
  if (states && states.length > 0) {
    // Filter to only include valid states from our allowed list
    filterStates = states.filter(state => allowedStates.includes(state));
    console.log(`After filtering to allowed states: ${JSON.stringify(filterStates)}`);
  }
  
  console.log(`Filtering counties by states: ${filterStates.join(', ')}`);
  
  // Create the base query
  const baseQuery = db
    .select({
      id: counties.id,
      stateCode: counties.stateCode,
      stateName: counties.stateName,
      countyCode: counties.countyCode,
      countyName: counties.countyName
    })
    .from(counties);
  
  // Execute filtered query with explict condition
  console.log(`Final filter states: ${JSON.stringify(filterStates)}`);
  const countiesWithCreeks = await baseQuery
    .where(inArray(counties.stateCode, filterStates))
    .orderBy(counties.stateName, counties.countyName);
  
  console.log(`Found ${countiesWithCreeks.length} counties with creeks for states: ${filterStates.join(', ')}`);
  
  // Don't cache the results anymore
  return countiesWithCreeks;
}

/**
 * Get cached creek list or fetch from DB if not cached
 */
export async function getCachedCreeks(options: CacheOptions = {}) {
  // Always get fresh data, completely bypassing cache
  console.log(`Fetching fresh data for all creeks, completely bypassing cache`);
  
  // Always fetch directly from database
  const allCreeks = await db
    .select({
      creek: creeks,
      county: counties
    })
    .from(creeks)
    .leftJoin(counties, eq(creeks.countyId, counties.id))
    .orderBy(desc(creeks.lastUpdated));
  
  // Format the results with extracted current values for consistency
  const results = allCreeks.map(row => {
    let currentDepth = null;
    let currentFlow = null;
    
    // Extract current depth and flow from metadata if available
    if (row.creek.metadata && typeof row.creek.metadata === 'object') {
      const metadata = row.creek.metadata as any;
      const timeSeries = metadata?.value?.timeSeries || [];
      
      // Find depth data (USGS parameter code 00065)
      const depthSeries = timeSeries.find((series: any) => 
        series?.variable?.variableCode?.[0]?.value === '00065'
      );
      
      // Find flow data (USGS parameter code 00060)
      const flowSeries = timeSeries.find((series: any) => 
        series?.variable?.variableCode?.[0]?.value === '00060'
      );
      
      if (depthSeries?.values?.[0]?.value?.[0]) {
        currentDepth = parseFloat(depthSeries.values[0].value[0].value);
      }
      
      if (flowSeries?.values?.[0]?.value?.[0]) {
        currentFlow = parseFloat(flowSeries.values[0].value[0].value);
      }
    }
    
    return {
      ...row.creek,
      currentDepth,
      currentFlow,
      county: row.county
    };
  });
  
  // Don't cache the results anymore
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
  // Validate creekId before proceeding
  if (isNaN(creekId) || creekId <= 0) {
    console.error(`Invalid creek ID: ${creekId}`);
    throw new Error(`Invalid creek ID: ${creekId}`);
  }
  
  // Always refresh data, completely bypassing cache
  console.log(`Fetching fresh data for creek ${creekId}, completely bypassing cache`);
  
  try {
    // Dynamic import to avoid circular dependencies
    const { refreshCreekMetadata } = await import('./creek-metadata-processor');
    
    // Always refresh metadata from USGS API first
    await refreshCreekMetadata(creekId);
    console.log(`Refreshed metadata for creek ${creekId} from USGS API`);
  } catch (error) {
    console.warn(`Failed to refresh metadata for creek ${creekId}:`, error);
    // Continue to get the latest DB record even if refresh fails
  }
  
  // Fetch directly from database to get the most current record
  const [creek] = await db
    .select()
    .from(creeks)
    .leftJoin(counties, eq(creeks.countyId, counties.id))
    .where(eq(creeks.id, creekId));
  
  if (!creek) {
    return null;
  }
  
  // Extract current depth and flow from metadata for consistency
  let currentDepth = null;
  let currentFlow = null;
  
  if (creek.creeks.metadata && typeof creek.creeks.metadata === 'object') {
    const metadata = creek.creeks.metadata as any;
    const timeSeries = metadata?.value?.timeSeries || [];
    
    // Find depth data (USGS parameter code 00065)
    const depthSeries = timeSeries.find((series: any) => 
      series?.variable?.variableCode?.[0]?.value === '00065'
    );
    
    // Find flow data (USGS parameter code 00060)
    const flowSeries = timeSeries.find((series: any) => 
      series?.variable?.variableCode?.[0]?.value === '00060'
    );
    
    if (depthSeries?.values?.[0]?.value?.[0]) {
      currentDepth = parseFloat(depthSeries.values[0].value[0].value);
    }
    
    if (flowSeries?.values?.[0]?.value?.[0]) {
      currentFlow = parseFloat(flowSeries.values[0].value[0].value);
    }
  }
  
  // Format the results with extracted current values
  const results = {
    ...creek.creeks,
    currentDepth,
    currentFlow,
    county: creek.counties
  };
  
  // Don't cache the results anymore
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