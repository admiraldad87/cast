import express from 'express';
import { db } from '@db';
import { creeks, counties } from '@db/schema';
import { eq } from 'drizzle-orm';
import { getWeatherByCoordinates } from '../services/weather-api';
import { logger } from '../utils/logger';

const router = express.Router();

// Get weather data for a creek location
router.get('/api/weather/creek/:id', async (req, res) => {
  try {
    const creekId = parseInt(req.params.id);
    
    // Get creek data
    const [creek] = await db
      .select()
      .from(creeks)
      .leftJoin(counties, eq(creeks.countyId, counties.id))
      .where(eq(creeks.id, creekId));
    
    if (!creek) {
      return res.status(404).json({ error: 'Creek not found' });
    }
    
    // Use county coordinates if creek doesn't have specific coordinates
    const latitude = creek.creeks.latitude || creek.counties?.latitude;
    const longitude = creek.creeks.longitude || creek.counties?.longitude;
    
    if (!latitude || !longitude) {
      return res.status(404).json({ 
        error: 'Location coordinates not available for this creek' 
      });
    }
    
    // Get weather data
    const weatherData = await getWeatherByCoordinates(latitude, longitude);
    
    if (!weatherData) {
      return res.status(503).json({ 
        error: 'Weather data currently unavailable' 
      });
    }
    
    res.json(weatherData);
  } catch (error) {
    logger.error('Error fetching creek weather data:', error);
    res.status(500).json({ error: 'Failed to fetch weather data' });
  }
});

export default router;