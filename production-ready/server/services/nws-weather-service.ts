/**
 * National Weather Service API Integration
 * Provides 3-day hourly weather forecasts with alerts for creek pages
 */
import axios from 'axios';
import { logger } from '../utils/logger';

// Cache for grid points to avoid repeated API calls
const gridPointCache = new Map<string, any>();
const forecastCache = new Map<string, { data: any; timestamp: number }>();
const alertCache = new Map<string, { data: any; timestamp: number }>();

const CACHE_TTL = 30 * 60 * 1000; // 30 minutes cache
const GRID_CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours for grid points

export interface HourlyForecast {
  startTime: string;
  endTime: string;
  temperature: number;
  temperatureUnit: string;
  temperatureTrend?: string;
  probabilityOfPrecipitation: {
    value: number | null;
  };
  relativeHumidity: {
    value: number | null;
  };
  windSpeed: string;
  windDirection: string;
  icon: string;
  shortForecast: string;
  detailedForecast: string;
  dewpoint?: {
    value: number;
    unitCode: string;
  };
}

export interface WeatherAlert {
  id: string;
  type: string;
  title: string;
  description: string;
  severity: 'minor' | 'moderate' | 'severe' | 'extreme';
  urgency: 'immediate' | 'expected' | 'future' | 'past';
  certainty: 'observed' | 'likely' | 'possible' | 'unlikely';
  event: string;
  effective: string;
  expires: string;
  senderName: string;
  headline: string;
  instruction?: string;
  areaDesc: string;
}

export interface NWSWeatherData {
  forecast: HourlyForecast[];
  alerts: WeatherAlert[];
  gridPoint: {
    office: string;
    gridX: number;
    gridY: number;
  };
  location: {
    latitude: number;
    longitude: number;
  };
}

export class NWSWeatherService {
  private baseUrl = 'https://api.weather.gov';
  private userAgent = 'OurCasts Creek Weather/1.0 (https://ourcasts.com)';

  constructor() {
    logger.info('NWS Weather Service initialized');
  }

  /**
   * Get 3-day hourly forecast for coordinates
   */
  async get3DayHourlyForecast(latitude: number, longitude: number): Promise<NWSWeatherData | null> {
    try {
      const cacheKey = `${latitude},${longitude}`;
      
      // Check cache first
      const cached = forecastCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        logger.info(`Returning cached NWS forecast for ${latitude}, ${longitude}`);
        return cached.data;
      }

      // Get grid point information
      const gridPoint = await this.getGridPoint(latitude, longitude);
      if (!gridPoint) {
        logger.error('Failed to get grid point for coordinates');
        return null;
      }

      // Get hourly forecast
      const forecast = await this.getHourlyForecast(gridPoint.office, gridPoint.gridX, gridPoint.gridY);
      if (!forecast) {
        logger.error('Failed to get hourly forecast');
        return null;
      }

      // Get weather alerts for the area
      const alerts = await this.getWeatherAlerts(latitude, longitude);

      // Filter to 3 days (72 hours)
      const now = new Date();
      const threeDaysLater = new Date(now.getTime() + (72 * 60 * 60 * 1000));
      
      const filteredForecast = forecast.filter((period: HourlyForecast) => {
        const periodTime = new Date(period.startTime);
        return periodTime <= threeDaysLater;
      });

      const weatherData: NWSWeatherData = {
        forecast: filteredForecast,
        alerts: alerts || [],
        gridPoint,
        location: { latitude, longitude }
      };

      // Cache the result
      forecastCache.set(cacheKey, {
        data: weatherData,
        timestamp: Date.now()
      });

      logger.info(`Retrieved NWS forecast for ${latitude}, ${longitude} with ${filteredForecast.length} periods`);
      return weatherData;

    } catch (error) {
      logger.error('Error fetching NWS weather data:', error);
      return null;
    }
  }

  /**
   * Get grid point information for coordinates
   */
  private async getGridPoint(latitude: number, longitude: number): Promise<any> {
    const cacheKey = `grid_${latitude}_${longitude}`;
    
    // Check long-term cache for grid points
    const cached = gridPointCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < GRID_CACHE_TTL) {
      return cached.data;
    }

    try {
      const response = await axios.get(`${this.baseUrl}/points/${latitude},${longitude}`, {
        headers: {
          'User-Agent': this.userAgent
        },
        timeout: 10000
      });

      const gridData = {
        office: response.data.properties.cwa,
        gridX: response.data.properties.gridX,
        gridY: response.data.properties.gridY,
        forecastHourly: response.data.properties.forecastHourly
      };

      // Cache grid point data
      gridPointCache.set(cacheKey, {
        data: gridData,
        timestamp: Date.now()
      });

      return gridData;
    } catch (error) {
      logger.error('Error fetching grid point:', error);
      return null;
    }
  }

  /**
   * Get hourly forecast from NWS
   */
  private async getHourlyForecast(office: string, gridX: number, gridY: number): Promise<HourlyForecast[] | null> {
    try {
      const response = await axios.get(`${this.baseUrl}/gridpoints/${office}/${gridX},${gridY}/forecast/hourly`, {
        headers: {
          'User-Agent': this.userAgent
        },
        timeout: 15000
      });

      return response.data.properties.periods;
    } catch (error) {
      logger.error('Error fetching hourly forecast:', error);
      return null;
    }
  }

  /**
   * Get weather alerts for coordinates
   */
  private async getWeatherAlerts(latitude: number, longitude: number): Promise<WeatherAlert[]> {
    const cacheKey = `alerts_${latitude}_${longitude}`;
    
    // Check cache first
    const cached = alertCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < (10 * 60 * 1000)) { // 10 minute cache for alerts
      return cached.data;
    }

    try {
      const response = await axios.get(`${this.baseUrl}/alerts/active`, {
        params: {
          point: `${latitude},${longitude}`
        },
        headers: {
          'User-Agent': this.userAgent
        },
        timeout: 10000
      });

      const alerts: WeatherAlert[] = response.data.features.map((feature: any) => ({
        id: feature.properties.id,
        type: feature.properties.messageType,
        title: feature.properties.headline,
        description: feature.properties.description,
        severity: feature.properties.severity?.toLowerCase() || 'moderate',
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

      // Cache alerts
      alertCache.set(cacheKey, {
        data: alerts,
        timestamp: Date.now()
      });

      return alerts;
    } catch (error) {
      logger.error('Error fetching weather alerts:', error);
      return [];
    }
  }

  /**
   * Filter forecast by time periods
   */
  filterForecastByPeriod(forecast: HourlyForecast[], hours: number): HourlyForecast[] {
    const now = new Date();
    const endTime = new Date(now.getTime() + (hours * 60 * 60 * 1000));
    
    return forecast.filter(period => {
      const periodTime = new Date(period.startTime);
      return periodTime <= endTime;
    });
  }

  /**
   * Group forecast by day for better organization
   */
  groupForecastByDay(forecast: HourlyForecast[]): Record<string, HourlyForecast[]> {
    const grouped: Record<string, HourlyForecast[]> = {};
    
    forecast.forEach(period => {
      const date = new Date(period.startTime).toDateString();
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(period);
    });
    
    return grouped;
  }
}

// Export singleton instance
export const nwsWeatherService = new NWSWeatherService();