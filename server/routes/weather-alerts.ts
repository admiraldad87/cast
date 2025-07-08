import { Router } from 'express';
import { z } from 'zod';

const router = Router();

// Weather alerts endpoint
router.get('/alerts', async (req, res) => {
  try {
    const lat = parseFloat(req.query.lat as string);
    const lon = parseFloat(req.query.lon as string);
    
    if (!lat || !lon) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }
    
    // Fetch weather alerts from National Weather Service
    const response = await fetch(
      `https://api.weather.gov/alerts/active?point=${lat},${lon}`
    );
    
    if (!response.ok) {
      return res.status(response.status).json({ 
        error: 'Failed to fetch weather alerts',
        details: response.statusText 
      });
    }
    
    const data = await response.json();
    
    // Transform the alerts to match our interface
    const alerts = data.features?.map((feature: any) => ({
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
    })) || [];
    
    res.json({ alerts });
  } catch (error) {
    console.error('Weather alerts error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;