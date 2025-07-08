import Redis from 'ioredis';

// Simple in-memory cache implementation for fallback
class MemoryCache {
  private cache: Map<string, { value: any; expiry: number | null }>;
  private connected: boolean = true;

  constructor() {
    this.cache = new Map();
    console.log('Using memory cache as Redis fallback');
  }

  async get(key: string): Promise<string | null> {
    const item = this.cache.get(key);
    if (!item) return null;
    
    // Check if the item has expired
    if (item.expiry && item.expiry < Date.now()) {
      this.cache.delete(key);
      return null;
    }
    
    return typeof item.value === 'string' 
      ? item.value 
      : JSON.stringify(item.value);
  }

  async set(key: string, value: any, expiry?: number): Promise<'OK'> {
    let expiryTime: number | null = null;
    if (expiry) {
      expiryTime = Date.now() + expiry * 1000;
    }
    this.cache.set(key, { value, expiry: expiryTime });
    return 'OK';
  }

  async del(key: string): Promise<number> {
    const exists = this.cache.has(key);
    this.cache.delete(key);
    return exists ? 1 : 0;
  }

  async flushall(): Promise<'OK'> {
    this.cache.clear();
    return 'OK';
  }

  async keys(pattern: string): Promise<string[]> {
    // Simple pattern matching for keys (only supports *)
    if (pattern === '*') {
      return Array.from(this.cache.keys());
    }
    
    // Remove wildcards and check if key includes the pattern
    const searchPattern = pattern.replace('*', '');
    return Array.from(this.cache.keys()).filter(key => 
      key.includes(searchPattern)
    );
  }

  // Check if connected
  status(): string {
    return this.connected ? 'ready' : 'end';
  }
}

// Try to create Redis client with a shorter timeout
let redis: Redis | MemoryCache;
let useMemoryCache = false;
const maxConnectAttempts = 1; // Only try once to connect to Redis

try {
  const client = new Redis({
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD,
    connectTimeout: 3000, // Short timeout (3 seconds)
    maxRetriesPerRequest: maxConnectAttempts,
    retryStrategy: (times) => {
      if (times >= maxConnectAttempts) {
        // Stop retrying after maxConnectAttempts
        useMemoryCache = true;
        return null; // Stop retrying
      }
      // Short exponential backoff
      return Math.min(times * 100, 2000);
    }
  });

  // Set up event handlers
  client.on('error', (error) => {
    console.error('Redis connection error:', error);
    if (!useMemoryCache) {
      console.log('Switching to in-memory cache fallback');
      useMemoryCache = true;
      redis = new MemoryCache();
    }
  });

  client.on('connect', () => {
    console.log('Successfully connected to Redis');
    useMemoryCache = false;
  });

  client.on('end', () => {
    console.log('Redis connection ended');
    if (!useMemoryCache) {
      console.log('Switching to in-memory cache fallback');
      useMemoryCache = true;
      redis = new MemoryCache();
    }
  });

  // Initial assignment
  redis = client;

  // Test connection immediately
  client.ping().catch(() => {
    console.log('Redis ping failed, switching to in-memory cache');
    useMemoryCache = true;
    redis = new MemoryCache();
  });
} catch (error) {
  console.error('Error initializing Redis client:', error);
  console.log('Using memory cache as Redis fallback due to initialization error');
  useMemoryCache = true;
  redis = new MemoryCache();
}

// Export the appropriate client (Redis or Memory Cache)
export default redis;