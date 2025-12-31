import { db } from '../db-fixed';
import { notifications } from '../../db/schema';

interface WeatherAlert {
  id: string;
  event: string;
  headline: string;
  areaDesc: string;
  severity: string;
  urgency: string;
  effective: string;
  expires: string;
  description: string;
  geometry?: any;
}

// Enhanced caching system for ultra-fast performance
interface CacheEntry {
  alerts: WeatherAlert[];
  timestamp: number;
  apiCallCount: number;
}

// Performance optimizations for high-frequency polling
const API_RATE_LIMIT = {
  maxCallsPerMinute: 100,
  callHistory: [] as number[],
  canMakeCall: function(): boolean {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    
    // Remove old entries
    this.callHistory = this.callHistory.filter(time => time > oneMinuteAgo);
    
    return this.callHistory.length < this.maxCallsPerMinute;
  },
  recordCall: function(): void {
    this.callHistory.push(Date.now());
  }
};

// Haversine formula to calculate distance between two points in miles
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3959; // Radius of Earth in miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Check if alert geometry intersects with radius around point
function isAlertWithinRadius(alertGeometry: any, centerLat: number, centerLon: number, radiusMiles: number): boolean {
  if (!alertGeometry || !alertGeometry.coordinates) {
    return true; // Include alerts without geometry data to be safe
  }

  // Handle different geometry types
  if (alertGeometry.type === 'Polygon') {
    // Check if any point of the polygon is within radius
    const coordinates = alertGeometry.coordinates[0]; // First ring of polygon
    for (const coord of coordinates) {
      const [lon, lat] = coord;
      const distance = calculateDistance(centerLat, centerLon, lat, lon);
      if (distance <= radiusMiles) {
        return true;
      }
    }
    return false;
  } else if (alertGeometry.type === 'MultiPolygon') {
    // Check all polygons in multipolygon
    for (const polygon of alertGeometry.coordinates) {
      const coordinates = polygon[0]; // First ring of each polygon
      for (const coord of coordinates) {
        const [lon, lat] = coord;
        const distance = calculateDistance(centerLat, centerLon, lat, lon);
        if (distance <= radiusMiles) {
          return true;
        }
      }
    }
    return false;
  } else if (alertGeometry.type === 'Point') {
    const [lon, lat] = alertGeometry.coordinates;
    const distance = calculateDistance(centerLat, centerLon, lat, lon);
    return distance <= radiusMiles;
  }
  
  // Default to including alert if geometry type is unknown
  return true;
}

interface UserFavorite {
  userId: number;
  creekId: number;
  creekName: string;
  latitude: string;
  longitude: string;
  username: string;
}

// Cache durations for ultra-fast performance
const CACHE_DURATION = 2 * 60 * 1000; // 2 minutes for fast updates (reduced from 30 minutes)
const URGENT_CACHE_DURATION = 30 * 1000; // 30 seconds for urgent alerts

let alertCache = new Map<string, CacheEntry>();

export class WeatherAlertMonitor {
  private static async fetchWeatherAlerts(lat: number, lon: number): Promise<WeatherAlert[]> {
    const cacheKey = this.getAlertCacheKey(lat, lon);
    const now = Date.now();
    
    // Check cache first for ultra-fast performance
    const cached = alertCache.get(cacheKey);
    if (cached) {
      const cacheAge = now - cached.timestamp;
      const maxAge = this.isUrgentAlert(cached.alerts) ? URGENT_CACHE_DURATION : CACHE_DURATION;
      
      if (cacheAge < maxAge) {
        return cached.alerts; // Return cached data for speed
      }
    }
    
    // Rate limiting protection
    if (!API_RATE_LIMIT.canMakeCall()) {
      console.log(`Rate limit reached, using cached data for ${lat},${lon}`);
      return cached ? cached.alerts : [];
    }
    
    try {
      API_RATE_LIMIT.recordCall();
      
      // First try point-based alerts for the specific location with proper headers
      let response = await fetch(
        `https://api.weather.gov/alerts/active?point=${lat},${lon}`,
        {
          headers: {
            'User-Agent': 'OurCasts-Weather-Monitor/1.0 (contact@ourcasts.com)',
            'Accept': 'application/json'
          }
        }
      );
      
      let data: any = {};
      if (response.ok) {
        data = await response.json();
      }
      
      let alerts = data.features || [];
      
      // If no point-based alerts, try state-wide alerts as fallback
      if (alerts.length === 0) {
        // Determine state from coordinates
        let state = '';
        if (lat >= 38.4 && lat <= 42.5 && lon >= -84.8 && lon <= -80.5) state = 'OH';
        else if (lat >= 39.7 && lat <= 42.5 && lon >= -80.5 && lon <= -74.7) state = 'PA';
        else if (lat >= 37.0 && lat <= 40.6 && lon >= -82.6 && lon <= -77.7) state = 'WV';
        else if (lat >= 36.5 && lat <= 39.1 && lon >= -89.6 && lon <= -81.9) state = 'KY';
        else if (lat >= 37.8 && lat <= 41.8 && lon >= -88.1 && lon <= -84.8) state = 'IN';
        
        if (state) {
          const stateResponse = await fetch(
            `https://api.weather.gov/alerts/active?area=${state}`,
            {
              headers: {
                'User-Agent': 'OurCasts-Weather-Monitor/1.0 (contact@ourcasts.com)',
                'Accept': 'application/json'
              }
            }
          );
          
          if (stateResponse.ok) {
            const stateData = await stateResponse.json();
            alerts = stateData.features || [];
          }
        }
      }
      
      const processedAlerts = alerts.map((feature: any) => ({
        id: feature.properties.id,
        event: feature.properties.event,
        headline: feature.properties.headline,
        areaDesc: feature.properties.areaDesc,
        severity: feature.properties.severity?.toLowerCase() || 'minor',
        urgency: feature.properties.urgency?.toLowerCase() || 'expected',
        effective: feature.properties.effective,
        expires: feature.properties.expires,
        description: feature.properties.description,
        geometry: feature.geometry
      })).filter(alert => {
        // Filter by 30-mile radius for background monitoring
        return isAlertWithinRadius(alert.geometry, lat, lon, 30);
      });
      
      // Cache the results with enhanced metadata
      alertCache.set(cacheKey, {
        alerts: processedAlerts,
        timestamp: now,
        apiCallCount: (cached?.apiCallCount || 0) + 1
      });
      
      return processedAlerts;
    } catch (error) {
      console.error('Error fetching weather alerts:', error);
      // Return cached data if available, otherwise empty array
      const cached = alertCache.get(cacheKey);
      return cached ? cached.alerts : [];
    }
  }

  private static async getUserFavoriteCreeks(): Promise<UserFavorite[]> {
    try {
      const result = await db.execute(`
        SELECT DISTINCT
          cf.user_id,
          cf.creek_id,
          c.name as creek_name,
          c.latitude,
          c.longitude,
          u.username
        FROM creek_favorites cf
        JOIN creeks c ON cf.creek_id = c.id
        JOIN users u ON cf.user_id = u.id
        WHERE c.latitude IS NOT NULL 
          AND c.longitude IS NOT NULL
          AND c.latitude != ''
          AND c.longitude != ''
      `);

      return result.rows.map((row: any) => ({
        userId: row.user_id,
        creekId: row.creek_id,
        creekName: row.creek_name,
        latitude: row.latitude,
        longitude: row.longitude,
        username: row.username
      }));
    } catch (error: any) {
      if (error && (error as any).code === '42P01') {
        console.warn('creek_favorites table not found; skipping weather alert favorites lookup. This is expected if favorites have not been migrated yet.');
        return [];
      }
      console.error('Error fetching user favorite creeks:', error);
      return [];
    }
  }

  private static async sendWeatherAlertNotification(
    userId: number, 
    creekName: string, 
    alert: WeatherAlert
  ): Promise<void> {
    try {
      const title = `Weather Alert: ${alert.event}`;
      const message = `New ${alert.severity} weather alert for ${creekName}: ${alert.headline}`;
      
      await db.insert(notifications).values({
        userId: userId,
        message: `${title}: ${message}`,
        type: 'creek_update', // Using existing enum value
        metadata: {
          alertId: alert.id,
          creekName: creekName,
          severity: alert.severity,
          urgency: alert.urgency,
          event: alert.event,
          areaDesc: alert.areaDesc,
          effective: alert.effective,
          expires: alert.expires
        },
        isRead: false
      });

      console.log(`Weather alert notification sent to user ${userId} for creek ${creekName}: ${alert.event}`);
    } catch (error) {
      console.error('Error sending weather alert notification:', error);
    }
  }

  private static async sendConsolidatedWeatherAlertNotification(
    userId: number, 
    alert: WeatherAlert,
    creekNames: string[]
  ): Promise<void> {
    try {
      const title = `Weather Alert: ${alert.event}`;
      let message: string;
      
      if (creekNames.length === 1) {
        message = `New ${alert.severity} weather alert for ${creekNames[0]}: ${alert.headline}`;
      } else {
        message = `New ${alert.severity} weather alert affects ${creekNames.length} of your favorite creeks: ${alert.headline}`;
      }
      
      await db.insert(notifications).values({
        userId: userId,
        message: `${title}: ${message}`,
        type: 'creek_update', // Using existing enum value
        metadata: {
          alertId: alert.id,
          creekNames: creekNames,
          severity: alert.severity,
          urgency: alert.urgency,
          event: alert.event,
          areaDesc: alert.areaDesc,
          effective: alert.effective,
          expires: alert.expires,
          consolidated: true,
          creekCount: creekNames.length
        },
        isRead: false
      });

      console.log(`Consolidated weather alert notification sent to user ${userId} for ${creekNames.length} creeks: ${alert.event}`);
    } catch (error) {
      console.error('Error sending consolidated weather alert notification:', error);
    }
  }

  private static getAlertCacheKey(lat: number, lon: number): string {
    // Round coordinates to reduce cache keys for nearby locations
    const roundedLat = Math.round(lat * 100) / 100;
    const roundedLon = Math.round(lon * 100) / 100;
    return `${roundedLat},${roundedLon}`;
  }

  private static isUrgentAlert(alerts: WeatherAlert[]): boolean {
    // Check if any alert is urgent/critical (requires faster cache refresh)
    return alerts.some(alert => 
      alert.urgency === 'immediate' || 
      alert.severity === 'extreme' || 
      alert.severity === 'severe' ||
      alert.event.toLowerCase().includes('warning') ||
      alert.event.toLowerCase().includes('tornado') ||
      alert.event.toLowerCase().includes('flash flood')
    );
  }

  private static hasNewAlerts(oldAlerts: WeatherAlert[], newAlerts: WeatherAlert[]): WeatherAlert[] {
    const oldAlertIds = new Set(oldAlerts.map(a => a.id));
    return newAlerts.filter(alert => !oldAlertIds.has(alert.id));
  }

  public static async checkWeatherAlertsForAllUsers(): Promise<void> {
    console.log('🌦️ Starting weather alert check for all users...');
    
    try {
      const userFavorites = await this.getUserFavoriteCreeks();
      console.log(`Checking weather alerts for ${userFavorites.length} user-creek combinations`);

      // Group favorites by user to consolidate notifications
      const userGroups = userFavorites.reduce((acc, favorite) => {
        if (!acc[favorite.userId]) {
          acc[favorite.userId] = [];
        }
        acc[favorite.userId].push(favorite);
        return acc;
      }, {} as Record<number, UserFavorite[]>);

      // Check alerts for each user's favorite creeks
      for (const [userId, favorites] of Object.entries(userGroups)) {
        console.log(`Checking alerts for user ${userId} with ${favorites.length} favorite creeks`);
        
        // Track unique alerts per user to consolidate notifications
        const userAlerts = new Map<string, { alert: WeatherAlert; creeks: string[] }>();
        
        for (const favorite of favorites) {
          const lat = parseFloat(favorite.latitude);
          const lon = parseFloat(favorite.longitude);
          
          if (isNaN(lat) || isNaN(lon)) {
            console.log(`Invalid coordinates for creek ${favorite.creekName}: ${favorite.latitude}, ${favorite.longitude}`);
            continue;
          }
          
          // Fetch alerts for this creek location
          const alerts = await this.fetchWeatherAlerts(lat, lon);
          
          if (alerts.length > 0) {
            // Check if we have new alerts (not already cached)
            const cacheKey = this.getAlertCacheKey(lat, lon);
            const cachedAlerts = alertCache.get(cacheKey)?.alerts || [];
            const newAlerts = this.hasNewAlerts(cachedAlerts, alerts);
            
            if (newAlerts.length > 0) {
              console.log(`Found ${newAlerts.length} new alerts for ${favorite.creekName}`);
              
              // Group alerts by alert ID to consolidate
              for (const alert of newAlerts) {
                if (userAlerts.has(alert.id)) {
                  // Add creek to existing alert
                  userAlerts.get(alert.id)!.creeks.push(favorite.creekName);
                } else {
                  // New alert for this user
                  userAlerts.set(alert.id, {
                    alert: alert,
                    creeks: [favorite.creekName]
                  });
                }
              }
              
              // Cache is already updated in fetchWeatherAlerts method
            }
          }
          
          // Small delay to avoid overwhelming the API
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        // Send consolidated notifications for this user
        for (const [alertId, alertData] of userAlerts) {
          await this.sendConsolidatedWeatherAlertNotification(
            parseInt(userId),
            alertData.alert,
            alertData.creeks
          );
        }
      }

      console.log('✅ Weather alert check completed');
    } catch (error) {
      console.error('Error in weather alert monitoring:', error);
    }
  }

  public static clearCache(): void {
    alertCache.clear();
    console.log('Weather alert cache cleared');
  }

  public static getCacheStats(): {
    cacheSize: number;
    totalApiCalls: number;
    rateLimitStatus: {
      callsThisMinute: number;
      maxCalls: number;
      canMakeCall: boolean;
    };
    entries: Array<{
      location: string;
      alertCount: number;
      lastUpdated: string;
      apiCalls: number;
      isUrgent: boolean;
    }>;
  } {
    const entries = Array.from(alertCache.entries()).map(([key, value]) => ({
      location: key,
      alertCount: value.alerts.length,
      lastUpdated: new Date(value.timestamp).toISOString(),
      apiCalls: value.apiCallCount,
      isUrgent: this.isUrgentAlert(value.alerts)
    }));

    const totalApiCalls = entries.reduce((sum, entry) => sum + entry.apiCalls, 0);

    return {
      cacheSize: alertCache.size,
      totalApiCalls,
      rateLimitStatus: {
        callsThisMinute: API_RATE_LIMIT.callHistory.length,
        maxCalls: API_RATE_LIMIT.maxCallsPerMinute,
        canMakeCall: API_RATE_LIMIT.canMakeCall()
      },
      entries
    };
  }
}

export default WeatherAlertMonitor;