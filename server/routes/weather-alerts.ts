import { Router } from 'express';
import { z } from 'zod';

// Global weather API call tracking for admin dashboard
let globalWeatherApiCalls = 0;
let dailyWeatherApiCalls = 0;
let lastResetDate = new Date().toDateString();

// Force deployment cache refresh - July 8, 2025

// Reset daily counter at midnight
function resetDailyCounterIfNeeded() {
  const today = new Date().toDateString();
  if (today !== lastResetDate) {
    dailyWeatherApiCalls = 0;
    lastResetDate = today;
  }
}

// Track API call for admin dashboard
function trackWeatherApiCall() {
  resetDailyCounterIfNeeded();
  globalWeatherApiCalls++;
  dailyWeatherApiCalls++;
}

// Export function to get stats for admin dashboard
export function getWeatherApiStats() {
  resetDailyCounterIfNeeded();
  return {
    totalCalls: globalWeatherApiCalls,
    callsToday: dailyWeatherApiCalls,
    lastResetDate: lastResetDate
  };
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
    return false; // Exclude alerts without geometry data for better filtering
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

// Filter alerts by radius
function filterAlertsByRadius(alerts: any[], centerLat: number, centerLon: number, radiusMiles: number): any[] {
  return alerts.filter(alert => {
    return isAlertWithinRadius(alert.geometry, centerLat, centerLon, radiusMiles);
  });
}

const router = Router();

// Simple debug endpoint to test PA alerts directly
router.get('/test-pa', async (req, res) => {
  try {
    console.log('🧪 Direct PA alert test starting...');
    
    const response = await fetch(
      'https://api.weather.gov/alerts/active?area=PA',
      {
        headers: {
          'User-Agent': 'OurCasts-Weather-Monitor/1.0 (contact@ourcasts.com)',
          'Accept': 'application/json'
        }
      }
    );
    
    const data = await response.json();
    const alerts = data.features || [];
    
    res.json({
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      status: response.status,
      alertCount: alerts.length,
      firstAlert: alerts[0]?.properties?.headline || null,
      success: response.ok
    });
  } catch (error) {
    res.json({
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      error: error.message,
      success: false
    });
  }
});

// Weather alerts endpoint - supports both point and state-based queries
router.get('/alerts', async (req, res) => {
  try {
    let alerts: any[] = [];
    
    // Check if we have state parameter for state-wide alerts
    const state = req.query.state as string;
    const lat = parseFloat(req.query.lat as string);
    const lon = parseFloat(req.query.lon as string);
    
    if (state) {
      // Fetch state-wide alerts with proper headers for deployment
      console.log(`🌦️ [${new Date().toISOString()}] Fetching state-wide alerts for ${state.toUpperCase()}`);
      console.log(`🔗 API URL: https://api.weather.gov/alerts/active?area=${state.toUpperCase()}`);
      
      // Create AbortController for better timeout handling in production
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout
      
      // Track this API call for admin dashboard statistics
      trackWeatherApiCall();
      
      const stateResponse = await fetch(
        `https://api.weather.gov/alerts/active?area=${state.toUpperCase()}`,
        {
          headers: {
            'User-Agent': 'OurCasts-Weather-Monitor/1.0 (contact@ourcasts.com)',
            'Accept': 'application/json'
          },
          signal: controller.signal
        }
      );
      
      clearTimeout(timeoutId);
      
      console.log(`📡 State response status: ${stateResponse.status} ${stateResponse.statusText}`);
      
      if (stateResponse.ok) {
        const stateData = await stateResponse.json();
        alerts = stateData.features || [];
        console.log(`✅ Found ${alerts.length} state-wide alerts for ${state}`);
        if (alerts.length > 0) {
          console.log(`🔍 First alert: ${alerts[0]?.properties?.headline || 'No headline'}`);
        }
      } else {
        console.error(`❌ Failed to fetch state alerts: ${stateResponse.status} ${stateResponse.statusText}`);
        const errorText = await stateResponse.text();
        console.error(`❌ Error response body: ${errorText}`);
        
        // Return empty alerts array instead of propagating error to frontend
        alerts = [];
      }
    } else if (!isNaN(lat) && !isNaN(lon)) {
      // Fetch point-based alerts first with proper headers for deployment
      const pointController = new AbortController();
      const pointTimeoutId = setTimeout(() => pointController.abort(), 15000);
      
      // Track this API call for admin dashboard statistics
      trackWeatherApiCall();
      
      const pointResponse = await fetch(
        `https://api.weather.gov/alerts/active?point=${lat},${lon}`,
        {
          headers: {
            'User-Agent': 'OurCasts-Weather-Monitor/1.0 (contact@ourcasts.com)',
            'Accept': 'application/json'
          },
          signal: pointController.signal
        }
      );
      
      clearTimeout(pointTimeoutId);
      
      if (pointResponse.ok) {
        const pointData = await pointResponse.json();
        alerts = pointData.features || [];
      }
      
      // If no point-based alerts, try to determine state and get state-wide alerts
      if (alerts.length === 0) {
        // Determine state from coordinates (simplified mapping)
        let inferredState = '';
        if (lat >= 38.4 && lat <= 42.5 && lon >= -84.8 && lon <= -80.5) inferredState = 'OH';
        else if (lat >= 39.7 && lat <= 42.5 && lon >= -80.5 && lon <= -74.7) inferredState = 'PA';
        else if (lat >= 37.0 && lat <= 40.6 && lon >= -82.6 && lon <= -77.7) inferredState = 'WV';
        else if (lat >= 36.5 && lat <= 39.1 && lon >= -89.6 && lon <= -81.9) inferredState = 'KY';
        else if (lat >= 37.8 && lat <= 41.8 && lon >= -88.1 && lon <= -84.8) inferredState = 'IN';
        
        if (inferredState) {
          const fallbackController = new AbortController();
          const fallbackTimeoutId = setTimeout(() => fallbackController.abort(), 15000);
          
          // Track this fallback API call for admin dashboard statistics
          trackWeatherApiCall();
          
          const stateResponse = await fetch(
            `https://api.weather.gov/alerts/active?area=${inferredState}`,
            {
              headers: {
                'User-Agent': 'OurCasts-Weather-Monitor/1.0 (contact@ourcasts.com)',
                'Accept': 'application/json'
              },
              signal: fallbackController.signal
            }
          );
          
          clearTimeout(fallbackTimeoutId);
          
          if (stateResponse.ok) {
            const stateData = await stateResponse.json();
            alerts = stateData.features || [];
          }
        }
      }
    } else {
      return res.status(400).json({ 
        error: 'Either state parameter or latitude/longitude coordinates are required' 
      });
    }
    
    // Transform the alerts to match our interface
    const transformedAlerts = alerts.map((feature: any) => ({
      id: feature.properties.id,
      type: feature.properties.event,
      title: feature.properties.headline,
      description: feature.properties.description,
      severity: feature.properties.severity?.toLowerCase() || 'minor',
      urgency: feature.properties.urgency?.toLowerCase() || 'expected',
      certainty: feature.properties.certainty?.toLowerCase() || 'possible',
      event: feature.properties.event,
      effective: feature.properties.effective,
      expires: feature.properties.expires,
      senderName: feature.properties.senderName,
      headline: feature.properties.headline,
      instruction: feature.properties.instruction,
      areaDesc: feature.properties.areaDesc,
      geometry: feature.geometry // Include geometry for radius filtering
    }));
    
    // Filter alerts by 30-mile radius if coordinates are provided
    let filteredAlerts = transformedAlerts;
    if (!isNaN(lat) && !isNaN(lon)) {
      filteredAlerts = filterAlertsByRadius(transformedAlerts, lat, lon, 30);
      console.log(`🎯 Filtered ${transformedAlerts.length} alerts to ${filteredAlerts.length} within 30 miles of ${lat}, ${lon}`);
      
      // Log distances for debugging
      filteredAlerts.forEach(alert => {
        console.log(`📍 Alert "${alert.event}" in ${alert.areaDesc} passed distance filter`);
      });
    }
    
    res.json({ alerts: filteredAlerts });
  } catch (error) {
    console.error('Weather alerts error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;