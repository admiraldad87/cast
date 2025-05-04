import axios from 'axios';
import NodeCache from 'node-cache';

/**
 * Service for fetching weather data to verify creek reports
 */
export class WeatherService {
  private cache: NodeCache;
  
  constructor() {
    // Cache weather data for 30 minutes to reduce API calls
    this.cache = new NodeCache({ stdTTL: 1800 });
  }
  
  /**
   * Get weather data by coordinates
   */
  async getWeatherByCoordinates(latitude?: string | number, longitude?: string | number): Promise<any> {
    try {
      if (!latitude || !longitude) {
        console.warn("Weather data fetch failed: Missing coordinates");
        return null;
      }
      
      // Create cache key
      const cacheKey = `weather_${latitude}_${longitude}`;
      
      // Check if data is in cache
      const cachedData = this.cache.get(cacheKey);
      if (cachedData) {
        return cachedData;
      }
      
      // Fetch data from weather API
      const weatherData = await this.fetchWeatherData(latitude, longitude);
      
      // Cache the data
      if (weatherData) {
        this.cache.set(cacheKey, weatherData);
      }
      
      return weatherData;
    } catch (error) {
      console.error("Error fetching weather data:", error);
      return null;
    }
  }
  
  /**
   * Fetch weather data from API
   * This uses OpenWeatherMap API, but could be replaced with any weather service
   */
  private async fetchWeatherData(latitude: string | number, longitude: string | number): Promise<any> {
    try {
      // Use the OpenWeatherMap API key from environment variables
      const apiKey = process.env.OPENWEATHER_API_KEY;
      
      if (!apiKey) {
        console.warn("OpenWeather API key is not set in environment variables");
        return this.getFallbackWeatherData();
      }
      
      const response = await axios.get(
        `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${apiKey}&units=imperial`
      );
      
      if (response.status !== 200) {
        throw new Error(`Weather API returned status code ${response.status}`);
      }
      
      // Transform the API response into a format suitable for our application
      return this.transformWeatherData(response.data);
    } catch (error) {
      console.error("Error fetching from weather API:", error);
      
      // Use fallback data if API call fails
      return this.getFallbackWeatherData();
    }
  }
  
  /**
   * Transform OpenWeatherMap API data into our application format
   */
  private transformWeatherData(apiData: any): any {
    // Extract the data we need from the API response
    return {
      timestamp: new Date().toISOString(),
      temperature: apiData.main?.temp,
      feels_like: apiData.main?.feels_like,
      humidity: apiData.main?.humidity,
      pressure: apiData.main?.pressure,
      wind_speed: apiData.wind?.speed,
      wind_direction: apiData.wind?.deg,
      precipitation: this.getPrecipitationAmount(apiData),
      weather_condition: apiData.weather?.[0]?.main,
      weather_description: apiData.weather?.[0]?.description,
      cloud_coverage: apiData.clouds?.all,
      visibility: apiData.visibility,
      source: "openweathermap",
      // For verification, we'd want historical data too
      recent_precipitation: this.getRecentPrecipitation(apiData),
    };
  }
  
  /**
   * Calculate precipitation from OpenWeatherMap data
   */
  private getPrecipitationAmount(apiData: any): number {
    // Rain in last hour (mm)
    const rainLastHour = apiData.rain?.['1h'] || 0;
    
    // Snow in last hour (mm)
    const snowLastHour = apiData.snow?.['1h'] || 0;
    
    // Total precipitation (rain + snow)
    return rainLastHour + snowLastHour;
  }
  
  /**
   * Get recent precipitation (for the last few days)
   * This would typically come from a separate API call to a historical data endpoint
   */
  private getRecentPrecipitation(apiData: any): number {
    // In a real implementation, we would make a call to a historical weather API
    // For now, we'll use the current precipitation as a fallback
    return this.getPrecipitationAmount(apiData) * 24; // Rough estimate of 24 hours
  }
  
  /**
   * Get fallback weather data when API is unavailable
   * This is minimal data that allows the verification process to continue with reduced accuracy
   */
  private getFallbackWeatherData(): any {
    return {
      timestamp: new Date().toISOString(),
      temperature: null,
      feels_like: null,
      humidity: null, 
      pressure: null,
      wind_speed: null,
      wind_direction: null,
      precipitation: null,
      weather_condition: null,
      weather_description: null,
      cloud_coverage: null,
      visibility: null,
      source: "fallback",
      recent_precipitation: null,
    };
  }
}

// Singleton instance
export const weatherService = new WeatherService();