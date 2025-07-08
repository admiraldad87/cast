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

let alertCache = new Map<string, WeatherAlert[]>();

export class WeatherAlertMonitor {
  private static async fetchWeatherAlerts(lat: number, lon: number): Promise<WeatherAlert[]> {
    try {
      // First try point-based alerts for the specific location
      let response = await fetch(
        `https://api.weather.gov/alerts/active?point=${lat},${lon}`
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
            `https://api.weather.gov/alerts/active?area=${state}`
          );
          
          if (stateResponse.ok) {
            const stateData = await stateResponse.json();
            alerts = stateData.features || [];
          }
        }
      }
      
      return alerts.map((feature: any) => ({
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
    } catch (error) {
      console.error('Error fetching weather alerts:', error);
      return [];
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
    } catch (error) {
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

  private static getAlertCacheKey(lat: number, lon: number): string {
    // Round coordinates to reduce cache keys for nearby locations
    const roundedLat = Math.round(lat * 100) / 100;
    const roundedLon = Math.round(lon * 100) / 100;
    return `${roundedLat},${roundedLon}`;
  }

  private static hasNewAlerts(oldAlerts: WeatherAlert[], newAlerts: WeatherAlert[]): WeatherAlert[] {
    const oldAlertIds = new Set(oldAlerts.map(a => a.id));
    return newAlerts.filter(alert => !oldAlertIds.has(alert.id));
  }

  public static async checkWeatherAlertsForAllUsers(): Promise<void> {
    console.log('Starting weather alert check for all users...');
    
    try {
      const userFavorites = await this.getUserFavoriteCreeks();
      console.log(`Checking weather alerts for ${userFavorites.length} user-creek combinations`);

      // Group favorites by location to minimize API calls
      const locationGroups = new Map<string, UserFavorite[]>();
      
      for (const favorite of userFavorites) {
        const lat = parseFloat(favorite.latitude);
        const lon = parseFloat(favorite.longitude);
        
        if (isNaN(lat) || isNaN(lon)) continue;
        
        const cacheKey = this.getAlertCacheKey(lat, lon);
        
        if (!locationGroups.has(cacheKey)) {
          locationGroups.set(cacheKey, []);
        }
        locationGroups.get(cacheKey)!.push(favorite);
      }

      let notificationsSent = 0;

      // Check each unique location
      for (const [cacheKey, favorites] of locationGroups) {
        const [latStr, lonStr] = cacheKey.split(',');
        const lat = parseFloat(latStr);
        const lon = parseFloat(lonStr);

        // Fetch current alerts for this location
        const currentAlerts = await this.fetchWeatherAlerts(lat, lon);
        
        // Get cached alerts for comparison
        const cachedAlerts = alertCache.get(cacheKey) || [];
        
        // Find new alerts
        const newAlerts = this.hasNewAlerts(cachedAlerts, currentAlerts);
        
        if (newAlerts.length > 0) {
          console.log(`Found ${newAlerts.length} new alerts for location ${cacheKey}`);
          
          // Send notifications to all users with favorites in this area
          for (const favorite of favorites) {
            for (const alert of newAlerts) {
              await this.sendWeatherAlertNotification(
                favorite.userId,
                favorite.creekName,
                alert
              );
              notificationsSent++;
            }
          }
        }

        // Update cache with current alerts
        alertCache.set(cacheKey, currentAlerts);
        
        // Rate limiting: wait 100ms between API calls
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      console.log(`Weather alert check completed. ${notificationsSent} notifications sent.`);
    } catch (error) {
      console.error('Error in weather alert monitoring:', error);
    }
  }

  public static clearCache(): void {
    alertCache.clear();
    console.log('Weather alert cache cleared');
  }
}

export default WeatherAlertMonitor;