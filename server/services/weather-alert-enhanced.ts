import { db } from '../db-fixed';
import { weatherAlerts, notifications } from '../../shared/schema';
import { eq, and, gte, lte, desc, sql } from 'drizzle-orm';
import axios from 'axios';
import { sendWeatherAlertNotification } from './push-notification-service.js';

interface NWSAlert {
  id: string;
  properties: {
    event: string;
    headline: string;
    areaDesc: string;
    severity: string;
    urgency: string;
    effective: string;
    expires: string;
    description: string;
    geometry?: any;
  };
  geometry?: any;
}

interface WeatherAlertData {
  alertId: string;
  event: string;
  headline: string;
  areaDesc: string;
  severity: string;
  urgency: string;
  effective: Date;
  expires: Date;
  description: string;
  latitude?: number;
  longitude?: number;
  stateCode: string;
  geometry?: any;
}

// Enhanced weather alert monitor with 120-second cycle
export class WeatherAlertMonitor {
  private static instance: WeatherAlertMonitor;
  private monitoringInterval: NodeJS.Timeout | null = null;
  private isRunning: boolean = false;
  private lastCheck: Date = new Date();
  private apiCallCount: number = 0;
  private readonly STATES = ['OH', 'IN', 'KY', 'TN', 'PA'];
  private readonly MONITORING_INTERVAL = 120 * 1000; // 120 seconds as requested

  private constructor() {}

  static getInstance(): WeatherAlertMonitor {
    if (!WeatherAlertMonitor.instance) {
      WeatherAlertMonitor.instance = new WeatherAlertMonitor();
    }
    return WeatherAlertMonitor.instance;
  }

  // Start the 120-second monitoring cycle
  startMonitoring(): void {
    if (this.isRunning) {
      console.log('🌦️ Weather alert monitoring already running');
      return;
    }

    console.log('🌦️ Starting weather alert monitoring - 120 second cycle');
    this.isRunning = true;
    
    // Run initial check
    this.performWeatherCheck();
    
    // Set up 120-second recurring cycle
    this.monitoringInterval = setInterval(() => {
      this.performWeatherCheck();
    }, this.MONITORING_INTERVAL);
  }

  stopMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
    this.isRunning = false;
    console.log('🌦️ Weather alert monitoring stopped');
  }

  private async performWeatherCheck(): Promise<void> {
    try {
      console.log('🌦️ Performing weather alert check...');
      this.lastCheck = new Date();
      
      // Fetch alerts for all 5 states
      const newAlerts: WeatherAlertData[] = [];
      
      for (const state of this.STATES) {
        try {
          const stateAlerts = await this.fetchAlertsForState(state);
          newAlerts.push(...stateAlerts);
          
          // Small delay between state requests to be respectful
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (error) {
          console.error(`Error fetching alerts for ${state}:`, error);
        }
      }

      // Process and store new alerts (deduplication handled by unique constraint)
      let newAlertsCount = 0;
      for (const alert of newAlerts) {
        try {
          await db.insert(weatherAlerts).values(alert).onConflictDoNothing();
          newAlertsCount++;
        } catch (error) {
          // Ignore duplicate key errors - this is expected behavior
          if (!error.message?.includes('duplicate key')) {
            console.error('Error inserting alert:', error);
          }
        }
      }

      // Clean up expired alerts
      await this.cleanupExpiredAlerts();

      console.log(`🌦️ Weather check completed: ${newAlertsCount} new alerts processed`);
      
    } catch (error) {
      console.error('🌦️ Weather alert check failed:', error);
    }
  }

  private async fetchAlertsForState(state: string): Promise<WeatherAlertData[]> {
    const url = `https://api.weather.gov/alerts/active?area=${state}`;
    
    try {
      this.apiCallCount++;
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'OurCasts-Weather-Monitor/1.0 (contact@ourcasts.com)',
        },
        timeout: 10000, // 10 second timeout
      });

      if (!response.data?.features) {
        return [];
      }

      const alerts: WeatherAlertData[] = [];
      
      for (const feature of response.data.features) {
        const alert: NWSAlert = feature;
        
        // Extract latitude/longitude from geometry if available
        let latitude: number | undefined;
        let longitude: number | undefined;
        
        if (alert.geometry?.coordinates) {
          // Handle different geometry types
          const coords = alert.geometry.coordinates;
          if (Array.isArray(coords) && coords.length >= 2) {
            longitude = coords[0];
            latitude = coords[1];
          }
        }

        const alertData: WeatherAlertData = {
          alertId: alert.id,
          event: alert.properties.event,
          headline: alert.properties.headline,
          areaDesc: alert.properties.areaDesc,
          severity: alert.properties.severity,
          urgency: alert.properties.urgency,
          effective: new Date(alert.properties.effective),
          expires: new Date(alert.properties.expires),
          description: alert.properties.description,
          latitude,
          longitude,
          stateCode: state,
          geometry: alert.geometry,
        };

        alerts.push(alertData);
      }

      return alerts;
    } catch (error) {
      console.error(`Error fetching alerts for ${state}:`, error);
      return [];
    }
  }

  private async cleanupExpiredAlerts(): Promise<void> {
    try {
      const now = new Date();
      
      // 1. Remove alerts that have expired (past their expiration time)
      const expiredResult = await db.delete(weatherAlerts).where(lte(weatherAlerts.expires, now));
      const expiredCount = expiredResult.rowCount || 0;
      
      // 2. Remove older alerts when newer alerts of the same type exist in the same area
      // This prevents accumulation of superseded alerts
      const supersededAlerts = await db.execute(sql`
        DELETE FROM weather_alerts w1
        WHERE EXISTS (
          SELECT 1 FROM weather_alerts w2
          WHERE w2.event = w1.event
          AND w2.state_code = w1.state_code
          AND w2.area_desc = w1.area_desc
          AND w2.effective > w1.effective
          AND w2.id != w1.id
        )
      `);
      const supersededCount = supersededAlerts.rowCount || 0;
      
      if (expiredCount > 0 || supersededCount > 0) {
        console.log(`🧹 Cleaned up ${expiredCount} expired alerts and ${supersededCount} superseded alerts`);
      }
      
    } catch (error) {
      console.error('Error cleaning up expired alerts:', error);
    }
  }

  // Get all active alerts for weather page (all 5 states)
  async getAllActiveAlerts(): Promise<WeatherAlertData[]> {
    try {
      const alerts = await db
        .select()
        .from(weatherAlerts)
        .where(gte(weatherAlerts.expires, new Date()))
        .orderBy(desc(weatherAlerts.effective));
      
      return alerts;
    } catch (error) {
      console.error('Error fetching active alerts:', error);
      return [];
    }
  }

  // Get alerts for specific creek location (with radius filtering)
  async getAlertsForCreek(latitude: number, longitude: number, radiusMiles: number = 30): Promise<WeatherAlertData[]> {
    try {
      // Get all active alerts
      const allAlerts = await this.getAllActiveAlerts();
      
      // Filter by distance if location is provided
      if (latitude && longitude) {
        return allAlerts.filter(alert => {
          if (!alert.latitude || !alert.longitude) return false;
          
          const distance = this.calculateDistance(
            latitude, longitude,
            parseFloat(alert.latitude.toString()), 
            parseFloat(alert.longitude.toString())
          );
          
          return distance <= radiusMiles;
        });
      }
      
      return allAlerts;
    } catch (error) {
      console.error('Error fetching creek alerts:', error);
      return [];
    }
  }

  // Calculate distance between two points using Haversine formula
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 3959; // Earth's radius in miles
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  // Get monitoring status for admin dashboard
  getMonitoringStatus(): {
    running: boolean;
    lastCheck: Date;
    monitoringInterval: number;
    apiCallCount: number;
  } {
    return {
      running: this.isRunning,
      lastCheck: this.lastCheck,
      monitoringInterval: this.MONITORING_INTERVAL,
      apiCallCount: this.apiCallCount,
    };
  }

  // Reset API call counter (for daily reset)
  resetApiCallCount(): void {
    this.apiCallCount = 0;
  }

  // Manual cleanup method for admin use
  async manualCleanup(): Promise<{ expiredCount: number; supersededCount: number }> {
    try {
      const now = new Date();
      
      // 1. Remove alerts that have expired (past their expiration time)
      const expiredResult = await db.delete(weatherAlerts).where(lte(weatherAlerts.expires, now));
      const expiredCount = expiredResult.rowCount || 0;
      
      // 2. Remove older alerts when newer alerts of the same type exist in the same area
      const supersededAlerts = await db.execute(sql`
        DELETE FROM weather_alerts w1
        WHERE EXISTS (
          SELECT 1 FROM weather_alerts w2
          WHERE w2.event = w1.event
          AND w2.state_code = w1.state_code
          AND w2.area_desc = w1.area_desc
          AND w2.effective > w1.effective
          AND w2.id != w1.id
        )
      `);
      const supersededCount = supersededAlerts.rowCount || 0;
      
      console.log(`🧹 Manual cleanup: ${expiredCount} expired alerts and ${supersededCount} superseded alerts removed`);
      
      return { expiredCount, supersededCount };
    } catch (error) {
      console.error('Error in manual cleanup:', error);
      throw error;
    }
  }

  // Get cleanup statistics
  async getCleanupStats(): Promise<any> {
    try {
      const now = new Date();
      
      // Count total active alerts
      const totalAlerts = await db
        .select({ count: sql`COUNT(*)` })
        .from(weatherAlerts);
      
      // Count expired alerts ready for cleanup
      const expiredAlerts = await db
        .select({ count: sql`COUNT(*)` })
        .from(weatherAlerts)
        .where(lte(weatherAlerts.expires, now));
      
      // Count potentially superseded alerts
      const supersededAlerts = await db.execute(sql`
        SELECT COUNT(*) as count FROM weather_alerts w1
        WHERE EXISTS (
          SELECT 1 FROM weather_alerts w2
          WHERE w2.event = w1.event
          AND w2.state_code = w1.state_code
          AND w2.area_desc = w1.area_desc
          AND w2.effective > w1.effective
          AND w2.id != w1.id
        )
      `);
      
      // Get alerts by state
      const alertsByState = await db
        .select({ 
          stateCode: weatherAlerts.stateCode,
          count: sql`COUNT(*)` 
        })
        .from(weatherAlerts)
        .where(sql`expires > ${now}`)
        .groupBy(weatherAlerts.stateCode);
      
      return {
        totalAlerts: totalAlerts[0]?.count || 0,
        expiredAlerts: expiredAlerts[0]?.count || 0,
        supersededAlerts: supersededAlerts.rows[0]?.count || 0,
        alertsByState: alertsByState,
        lastCleanupTime: this.lastCheck,
      };
    } catch (error) {
      console.error('Error fetching cleanup stats:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const weatherAlertMonitor = WeatherAlertMonitor.getInstance();