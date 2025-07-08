/**
 * NWS Weather API Routes
 * Provides endpoints for National Weather Service weather data
 */
import { Router } from 'express';
import { nwsWeatherService } from '../services/nws-weather-service';
import { logger } from '../utils/logger';

const router = Router();

/**
 * Get 3-day hourly weather forecast for coordinates
 * GET /api/weather/forecast/hourly?lat=39.1234&lon=-84.5678&hours=72
 */
router.get('/api/weather/forecast/hourly', async (req, res) => {
  try {
    const { lat, lon, hours = 72 } = req.query;
    
    if (!lat || !lon) {
      return res.status(400).json({
        error: 'Missing required parameters',
        message: 'Both lat and lon parameters are required'
      });
    }

    const latitude = parseFloat(lat as string);
    const longitude = parseFloat(lon as string);
    const maxHours = parseInt(hours as string);

    if (isNaN(latitude) || isNaN(longitude)) {
      return res.status(400).json({
        error: 'Invalid coordinates',
        message: 'Latitude and longitude must be valid numbers'
      });
    }

    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return res.status(400).json({
        error: 'Invalid coordinate range',
        message: 'Latitude must be between -90 and 90, longitude between -180 and 180'
      });
    }

    logger.info(`Fetching NWS weather for coordinates: ${latitude}, ${longitude}`);
    
    const weatherData = await nwsWeatherService.get3DayHourlyForecast(latitude, longitude);
    
    if (!weatherData) {
      return res.status(503).json({
        error: 'Weather service unavailable',
        message: 'Unable to fetch weather data from National Weather Service'
      });
    }

    // Filter forecast to requested hours if specified
    if (maxHours && maxHours < 72) {
      weatherData.forecast = nwsWeatherService.filterForecastByPeriod(weatherData.forecast, maxHours);
    }

    res.json({
      success: true,
      data: weatherData,
      metadata: {
        totalPeriods: weatherData.forecast.length,
        alertCount: weatherData.alerts.length,
        source: 'National Weather Service',
        gridPoint: weatherData.gridPoint,
        coordinates: weatherData.location
      }
    });

  } catch (error) {
    logger.error('Error in weather forecast endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to process weather request'
    });
  }
});

/**
 * Get weather alerts for coordinates
 * GET /api/weather/alerts?lat=39.1234&lon=-84.5678
 */
router.get('/api/weather/alerts', async (req, res) => {
  try {
    const { lat, lon } = req.query;
    
    if (!lat || !lon) {
      return res.status(400).json({
        error: 'Missing required parameters',
        message: 'Both lat and lon parameters are required'
      });
    }

    const latitude = parseFloat(lat as string);
    const longitude = parseFloat(lon as string);

    if (isNaN(latitude) || isNaN(longitude)) {
      return res.status(400).json({
        error: 'Invalid coordinates',
        message: 'Latitude and longitude must be valid numbers'
      });
    }

    logger.info(`Fetching weather alerts for coordinates: ${latitude}, ${longitude}`);
    
    const weatherData = await nwsWeatherService.get3DayHourlyForecast(latitude, longitude);
    
    if (!weatherData) {
      return res.status(503).json({
        error: 'Weather service unavailable',
        message: 'Unable to fetch alerts from National Weather Service'
      });
    }

    res.json({
      success: true,
      alerts: weatherData.alerts,
      metadata: {
        alertCount: weatherData.alerts.length,
        coordinates: weatherData.location,
        source: 'National Weather Service'
      }
    });

  } catch (error) {
    logger.error('Error in weather alerts endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch weather alerts'
    });
  }
});

/**
 * Get weather forecast grouped by day
 * GET /api/weather/forecast/daily?lat=39.1234&lon=-84.5678
 */
router.get('/api/weather/forecast/daily', async (req, res) => {
  try {
    const { lat, lon } = req.query;
    
    if (!lat || !lon) {
      return res.status(400).json({
        error: 'Missing required parameters',
        message: 'Both lat and lon parameters are required'
      });
    }

    const latitude = parseFloat(lat as string);
    const longitude = parseFloat(lon as string);

    if (isNaN(latitude) || isNaN(longitude)) {
      return res.status(400).json({
        error: 'Invalid coordinates',
        message: 'Latitude and longitude must be valid numbers'
      });
    }

    const weatherData = await nwsWeatherService.get3DayHourlyForecast(latitude, longitude);
    
    if (!weatherData) {
      return res.status(503).json({
        error: 'Weather service unavailable',
        message: 'Unable to fetch weather data from National Weather Service'
      });
    }

    // Group forecast by day
    const groupedForecast = nwsWeatherService.groupForecastByDay(weatherData.forecast);

    res.json({
      success: true,
      data: {
        forecast: groupedForecast,
        alerts: weatherData.alerts
      },
      metadata: {
        days: Object.keys(groupedForecast).length,
        totalPeriods: weatherData.forecast.length,
        alertCount: weatherData.alerts.length,
        coordinates: weatherData.location,
        source: 'National Weather Service'
      }
    });

  } catch (error) {
    logger.error('Error in daily weather forecast endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to process daily weather request'
    });
  }
});

export default router;