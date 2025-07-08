import { Router } from 'express';
import { z } from 'zod';

const router = Router();

// Weather alerts endpoint - supports both point and state-based queries
router.get('/alerts', async (req, res) => {
  try {
    let alerts: any[] = [];
    
    // Check if we have state parameter for state-wide alerts
    const state = req.query.state as string;
    const lat = parseFloat(req.query.lat as string);
    const lon = parseFloat(req.query.lon as string);
    
    if (state) {
      // Fetch state-wide alerts
      const stateResponse = await fetch(
        `https://api.weather.gov/alerts/active?area=${state.toUpperCase()}`
      );
      
      if (stateResponse.ok) {
        const stateData = await stateResponse.json();
        alerts = stateData.features || [];
      }
    } else if (!isNaN(lat) && !isNaN(lon)) {
      // Fetch point-based alerts first
      const pointResponse = await fetch(
        `https://api.weather.gov/alerts/active?point=${lat},${lon}`
      );
      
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
          const stateResponse = await fetch(
            `https://api.weather.gov/alerts/active?area=${inferredState}`
          );
          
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
      areaDesc: feature.properties.areaDesc
    }));
    
    res.json({ alerts: transformedAlerts });
  } catch (error) {
    console.error('Weather alerts error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;