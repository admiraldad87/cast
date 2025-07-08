import axios from 'axios';
import { County } from '@db/schema';
import { logger } from '../utils/logger';

const WEATHER_API_KEY = process.env.WEATHER_API_KEY;
const WEATHER_API_URL = 'https://api.weatherapi.com/v1/current.json';

export interface WeatherData {
  current: {
    temp_f: number;
    temp_c: number;
    condition: {
      text: string;
      icon: string;
      code: number;
    };
    wind_mph: number;
    wind_kph: number;
    wind_degree: number;
    wind_dir: string;
    precip_mm: number;
    precip_in: number;
    humidity: number;
    cloud: number;
    feelslike_c: number;
    feelslike_f: number;
    vis_km: number;
    vis_miles: number;
    uv: number;
    gust_mph: number;
    gust_kph: number;
  };
  location: {
    name: string;
    region: string;
    country: string;
    lat: number;
    lon: number;
    tz_id: string;
    localtime_epoch: number;
    localtime: string;
  };
}

// In-memory cache for weather data to minimize API calls
const weatherCache: Record<string, { data: WeatherData; timestamp: number }> = {};
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes in milliseconds

/**
 * Get current weather data for a location by coordinates
 */
export async function getWeatherByCoordinates(
  latitude: number, 
  longitude: number
): Promise<WeatherData | null> {
  try {
    if (!WEATHER_API_KEY) {
      logger.warn('Weather API key is not set. Cannot fetch weather data.');
      return null;
    }

    const cacheKey = `${latitude},${longitude}`;
    const cached = weatherCache[cacheKey];
    
    // Return cached data if it's still valid
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.data;
    }

    const response = await axios.get(WEATHER_API_URL, {
      params: {
        key: WEATHER_API_KEY,
        q: `${latitude},${longitude}`,
        aqi: 'no'
      }
    });

    // Cache the results
    weatherCache[cacheKey] = {
      data: response.data,
      timestamp: Date.now()
    };

    return response.data;
  } catch (error) {
    logger.error('Error fetching weather data:', error);
    return null;
  }
}

/**
 * Get current weather data for a location by county
 */
export async function getWeatherByCounty(county: County): Promise<WeatherData | null> {
  try {
    if (!county.latitude || !county.longitude) {
      logger.warn(`County ${county.countyName} does not have latitude/longitude data.`);
      return null;
    }
    
    return await getWeatherByCoordinates(county.latitude, county.longitude);
  } catch (error) {
    logger.error(`Error fetching weather data for county ${county.countyName}:`, error);
    return null;
  }
}

/**
 * Get the precipitation forecast for a location
 * Returns the amount of precipitation in the last 24h
 */
export function getPrecipitation(weatherData: WeatherData | null): number {
  if (!weatherData) return 0;
  return weatherData.current.precip_in;
}

/**
 * Check if there's currently precipitation in the area
 */
export function isCurrentlyPrecipitating(weatherData: WeatherData | null): boolean {
  if (!weatherData) return false;
  return weatherData.current.precip_mm > 0;
}

/**
 * Get weather description based on condition code
 */
export function getWeatherConditionFromCode(code: number): string {
  // Weather condition codes from WeatherAPI
  if (code <= 1000) return 'Clear';
  if (code <= 1003) return 'Partly cloudy';
  if (code <= 1009) return 'Cloudy';
  if (code <= 1030) return 'Mist';
  if (code <= 1063) return 'Light rain';
  if (code <= 1087) return 'Thundery outbreaks';
  if (code <= 1117) return 'Blizzard';
  if (code <= 1135) return 'Fog';
  if (code <= 1147) return 'Freezing fog';
  if (code <= 1171) return 'Heavy rain';
  if (code <= 1192) return 'Rain';
  if (code <= 1201) return 'Heavy rain';
  if (code <= 1237) return 'Ice/Snow';
  if (code <= 1264) return 'Ice/Sleet';
  return 'Unknown';
}