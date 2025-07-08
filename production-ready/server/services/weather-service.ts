import axios from 'axios';

interface WeatherData {
  temperature: number;
  conditions: string;
  precipitation: number;
  humidity: number;
  windSpeed: number;
  localTime: string;
}

/**
 * Service for fetching weather data to verify creek reports
 * Uses OpenWeatherMap API for weather data retrieval
 */
export class WeatherService {
  private apiKey: string | undefined;
  private baseUrl: string;
  
  constructor() {
    this.apiKey = process.env.OPENWEATHER_API_KEY;
    this.baseUrl = 'https://api.openweathermap.org/data/2.5';
  }
  
  /**
   * Get current weather data for a location
   */
  async getWeatherData(latitude: string, longitude: string): Promise<WeatherData> {
    try {
      // If no API key, return simulated data based on the coordinates
      // This allows the feature to be demonstrated without an actual API key
      if (!this.apiKey) {
        console.warn('No OpenWeather API key found. Using simulated weather data.');
        return this.getSimulatedWeatherData(latitude, longitude);
      }
      
      const response = await axios.get(`${this.baseUrl}/weather`, {
        params: {
          lat: latitude,
          lon: longitude,
          appid: this.apiKey,
          units: 'imperial' // Use Fahrenheit
        }
      });
      
      const data = response.data;
      
      return {
        temperature: data.main.temp,
        conditions: data.weather[0].description,
        precipitation: data.rain ? data.rain['1h'] || 0 : 0,
        humidity: data.main.humidity,
        windSpeed: data.wind.speed,
        localTime: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error fetching weather data:', error);
      return this.getSimulatedWeatherData(latitude, longitude);
    }
  }
  
  /**
   * Provide simulated weather data when API key is unavailable
   * Calculates based on the latitude, longitude, and date
   * This is just for demonstration purposes when real API access is not available
   */
  private getSimulatedWeatherData(latitude: string, longitude: string): WeatherData {
    // Convert coordinates to numbers
    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);
    
    // Get current date factors
    const date = new Date();
    const dayOfYear = Math.floor((date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86400000);
    const hourOfDay = date.getHours();
    
    // Use location and date to generate consistent but varying weather
    // This creates different weather patterns for different locations
    const latFactor = Math.abs(Math.sin(lat / 10));
    const lonFactor = Math.abs(Math.cos(lon / 15));
    const seasonFactor = Math.sin((dayOfYear / 365) * 2 * Math.PI);
    const hourFactor = Math.sin((hourOfDay / 24) * 2 * Math.PI);
    
    // Calculate temperature based on latitude, season, and time of day
    // Lower latitudes are warmer, with seasonal and daily variations
    const baseTemp = 75 - (Math.abs(lat) / 1.5);
    const tempVariation = 25 * latFactor;
    const seasonalVariation = tempVariation * seasonFactor;
    const hourlyVariation = 10 * hourFactor;
    const temperature = baseTemp + seasonalVariation + hourlyVariation;
    
    // Generate precipitation probability based on longitude and season
    const basePrecip = lonFactor * 0.5;
    const seasonalPrecip = basePrecip * (seasonFactor + 1) / 2;
    const precipitation = Math.max(0, seasonalPrecip * Math.random());
    
    // Humidity is higher with precipitation and varies with temperature
    const baseHumidity = 60 + (precipitation * 50);
    const humidity = Math.min(100, Math.max(30, baseHumidity - (temperature - 70) / 2));
    
    // Wind speed varies with temperature differential and location
    const windSpeed = 5 + (10 * Math.abs(seasonFactor) * lonFactor);
    
    // Determine weather conditions based on calculated values
    let conditions = 'clear sky';
    if (precipitation > 0.3) {
      conditions = 'rain';
    } else if (humidity > 80) {
      conditions = 'mist';
    } else if (windSpeed > 10) {
      conditions = 'windy';
    } else if (humidity > 60) {
      conditions = 'partly cloudy';
    }
    
    return {
      temperature: Math.round(temperature * 10) / 10,
      conditions,
      precipitation: Math.round(precipitation * 100) / 100,
      humidity: Math.round(humidity),
      windSpeed: Math.round(windSpeed * 10) / 10,
      localTime: date.toISOString()
    };
  }
  
  /**
   * Determine if weather conditions match the reported creek conditions
   * Used for verifying user reports
   */
  verifyCreekConditions(
    reportedLevel: string, 
    reportedClarity: string, 
    weatherData: WeatherData
  ): { isConsistent: boolean; confidenceScore: number; notes: string[] } {
    const notes: string[] = [];
    let confidenceScore = 50; // Start with neutral score
    
    // Check precipitation against reported water level
    if (weatherData.precipitation > 0.5) {
      // Heavy rain should correlate with higher water levels
      if (['high', 'very_high', 'flooding'].includes(reportedLevel)) {
        confidenceScore += 15;
        notes.push('Heavy precipitation matches reported high water level');
      } else {
        confidenceScore -= 10;
        notes.push('Heavy precipitation does not match reported low/normal water level');
      }
    } else if (weatherData.precipitation < 0.1) {
      // Dry conditions should correlate with lower or normal water levels
      if (['low', 'very_low', 'normal'].includes(reportedLevel)) {
        confidenceScore += 10;
        notes.push('Dry conditions match reported normal/low water level');
      } else if (['high', 'very_high', 'flooding'].includes(reportedLevel)) {
        confidenceScore -= 15;
        notes.push('Dry conditions do not match reported high water level');
      }
    }
    
    // Check precipitation against reported water clarity
    if (weatherData.precipitation > 0.3) {
      // Rain often reduces clarity
      if (['murky', 'very_murky', 'opaque'].includes(reportedClarity)) {
        confidenceScore += 15;
        notes.push('Recent precipitation matches reported poor water clarity');
      } else if (['crystal_clear', 'clear'].includes(reportedClarity)) {
        confidenceScore -= 15;
        notes.push('Recent precipitation does not match reported clear water');
      }
    } else {
      // Dry periods often have better clarity
      if (['crystal_clear', 'clear', 'slightly_murky'].includes(reportedClarity)) {
        confidenceScore += 10;
        notes.push('Dry conditions match reported good water clarity');
      }
    }
    
    // Determine overall consistency
    const isConsistent = confidenceScore >= 60;
    
    return {
      isConsistent,
      confidenceScore,
      notes
    };
  }
}

// Create a singleton instance
export const weatherService = new WeatherService();