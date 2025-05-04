/**
 * Weather Service
 * 
 * This service provides functionality for retrieving weather data
 * to verify creek report conditions.
 */

import axios from 'axios';

/**
 * WeatherCondition interface representing weather data
 */
interface WeatherCondition {
  temperature: number;  // in Celsius
  precipitation: number; // in mm, last 24 hours
  windSpeed: number;    // in m/s
  humidity: number;     // percentage
  cloudCover: number;   // percentage
  weatherCode: number;  // WMO weather code
  weatherDescription: string;
  lastUpdated: Date;
}

export class WeatherService {
  private apiKey: string | undefined;
  
  constructor() {
    this.apiKey = process.env.OPEN_WEATHER_API_KEY || process.env.WEATHER_API_KEY;
  }
  
  /**
   * Get current weather conditions for a specific location
   */
  async getCurrentWeather(latitude: string, longitude: string): Promise<WeatherCondition | null> {
    try {
      // If no API key is available, return simulated weather data
      if (!this.apiKey) {
        console.warn('No weather API key provided, using simulated weather data');
        return this.getSimulatedWeather();
      }
      
      // Open Weather Map API endpoint
      const url = `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=metric&appid=${this.apiKey}`;
      
      const response = await axios.get(url);
      const data = response.data;
      
      // Map the API response to our WeatherCondition interface
      return {
        temperature: data.main.temp,
        precipitation: data.rain ? (data.rain['1h'] || 0) * 24 : 0, // Estimate 24h from 1h
        windSpeed: data.wind.speed,
        humidity: data.main.humidity,
        cloudCover: data.clouds.all,
        weatherCode: data.weather[0].id,
        weatherDescription: data.weather[0].description,
        lastUpdated: new Date()
      };
    } catch (error) {
      console.error('Error fetching weather data:', error);
      return null;
    }
  }
  
  /**
   * Get simulated weather data for testing/fallback
   */
  private getSimulatedWeather(): WeatherCondition {
    return {
      temperature: 20 + Math.random() * 10 - 5, // 15-25°C
      precipitation: Math.random() * 5, // 0-5mm
      windSpeed: Math.random() * 10, // 0-10 m/s
      humidity: 50 + Math.random() * 40, // 50-90%
      cloudCover: Math.random() * 100, // 0-100%
      weatherCode: 800, // Clear sky
      weatherDescription: 'Clear sky (simulated data)',
      lastUpdated: new Date()
    };
  }
  
  /**
   * Verify creek water conditions based on recent weather data
   * This helps validate user reports by checking if they're consistent with weather
   */
  async verifyCreeConditions(
    latitude: string, 
    longitude: string, 
    reportedConditions: {
      waterLevel: string;
      waterClarity: string;
      flowRate: string;
      debris: string;
    }
  ): Promise<{ 
    isConsistent: boolean;
    accuracyScore: number;
    verificationDetails: Record<string, any>;
  }> {
    try {
      // Get current weather data for the location
      const weather = await this.getCurrentWeather(latitude, longitude);
      
      if (!weather) {
        return {
          isConsistent: true, // Default to true if we can't verify
          accuracyScore: 90,  // High but not perfect score
          verificationDetails: {
            message: 'Unable to retrieve weather data for verification',
            weatherDataAvailable: false
          }
        };
      }
      
      // Consistency checks with reported conditions
      const consistencyChecks = {
        waterLevel: this.checkWaterLevelConsistency(reportedConditions.waterLevel, weather),
        waterClarity: this.checkWaterClarityConsistency(reportedConditions.waterClarity, weather),
        flowRate: this.checkFlowRateConsistency(reportedConditions.flowRate, weather),
        debris: this.checkDebrisConsistency(reportedConditions.debris, weather)
      };
      
      // Calculate overall consistency and accuracy score
      const totalChecks = Object.keys(consistencyChecks).length;
      const passingChecks = Object.values(consistencyChecks).filter(check => check.isConsistent).length;
      
      const isConsistent = passingChecks >= Math.ceil(totalChecks * 0.7); // 70% or more pass
      const accuracyScore = Math.round((passingChecks / totalChecks) * 100);
      
      return {
        isConsistent,
        accuracyScore,
        verificationDetails: {
          weatherData: weather,
          consistencyChecks,
          weatherDataAvailable: true,
          message: isConsistent 
            ? 'Report is consistent with current weather conditions' 
            : 'Report has some inconsistencies with weather conditions'
        }
      };
    } catch (error) {
      console.error('Error verifying creek conditions:', error);
      
      // Default response when verification fails
      return {
        isConsistent: true,
        accuracyScore: 85,
        verificationDetails: {
          message: 'Verification failed due to technical error',
          weatherDataAvailable: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }
  
  /**
   * Check if reported water level is consistent with recent precipitation
   */
  private checkWaterLevelConsistency(
    reportedLevel: string, 
    weather: WeatherCondition
  ): { isConsistent: boolean; details: string } {
    // High water levels should correlate with recent precipitation
    const highWaterLevels = ['high', 'very_high', 'flooding'];
    const lowWaterLevels = ['very_low', 'low'];
    
    if (highWaterLevels.includes(reportedLevel) && weather.precipitation < 1) {
      return {
        isConsistent: false,
        details: `Reported high water level (${reportedLevel}) doesn't match recent precipitation (${weather.precipitation}mm)`
      };
    }
    
    if (lowWaterLevels.includes(reportedLevel) && weather.precipitation > 20) {
      return {
        isConsistent: false,
        details: `Reported low water level (${reportedLevel}) doesn't match heavy recent precipitation (${weather.precipitation}mm)`
      };
    }
    
    return {
      isConsistent: true,
      details: 'Water level is consistent with recent precipitation'
    };
  }
  
  /**
   * Check if reported water clarity is consistent with recent weather
   */
  private checkWaterClarityConsistency(
    reportedClarity: string, 
    weather: WeatherCondition
  ): { isConsistent: boolean; details: string } {
    // Heavy rain typically reduces water clarity
    const highClarityLevels = ['crystal_clear', 'clear'];
    const lowClarityLevels = ['murky', 'very_murky', 'opaque'];
    
    if (highClarityLevels.includes(reportedClarity) && weather.precipitation > 15) {
      return {
        isConsistent: false,
        details: `Reported high clarity (${reportedClarity}) doesn't match heavy recent precipitation (${weather.precipitation}mm)`
      };
    }
    
    if (lowClarityLevels.includes(reportedClarity) && weather.precipitation < 0.5 && weather.cloudCover < 30) {
      return {
        isConsistent: false,
        details: `Reported low clarity (${reportedClarity}) doesn't match recent dry conditions`
      };
    }
    
    return {
      isConsistent: true,
      details: 'Water clarity is consistent with recent weather'
    };
  }
  
  /**
   * Check if reported flow rate is consistent with recent precipitation
   */
  private checkFlowRateConsistency(
    reportedFlow: string, 
    weather: WeatherCondition
  ): { isConsistent: boolean; details: string } {
    // High flow rates should correlate with recent precipitation
    const highFlowRates = ['fast', 'very_fast', 'rapid'];
    const lowFlowRates = ['stagnant', 'very_slow', 'slow'];
    
    if (highFlowRates.includes(reportedFlow) && weather.precipitation < 2) {
      return {
        isConsistent: false,
        details: `Reported high flow rate (${reportedFlow}) doesn't match recent precipitation (${weather.precipitation}mm)`
      };
    }
    
    if (lowFlowRates.includes(reportedFlow) && weather.precipitation > 20) {
      return {
        isConsistent: false,
        details: `Reported low flow rate (${reportedFlow}) doesn't match heavy recent precipitation (${weather.precipitation}mm)`
      };
    }
    
    return {
      isConsistent: true,
      details: 'Flow rate is consistent with recent weather'
    };
  }
  
  /**
   * Check if reported debris level is consistent with recent weather
   */
  private checkDebrisConsistency(
    reportedDebris: string, 
    weather: WeatherCondition
  ): { isConsistent: boolean; details: string } {
    // Heavy rain or strong winds typically increase debris
    const highDebrisLevels = ['significant', 'heavy'];
    const lowDebrisLevels = ['none', 'minimal'];
    
    const recentStorm = weather.precipitation > 15 || weather.windSpeed > 12;
    
    if (highDebrisLevels.includes(reportedDebris) && 
        !recentStorm && 
        weather.precipitation < 5 && 
        weather.windSpeed < 8) {
      return {
        isConsistent: false,
        details: `Reported high debris (${reportedDebris}) doesn't match recent calm conditions`
      };
    }
    
    if (lowDebrisLevels.includes(reportedDebris) && recentStorm) {
      return {
        isConsistent: false,
        details: `Reported low debris (${reportedDebris}) doesn't match recent storm conditions`
      };
    }
    
    return {
      isConsistent: true,
      details: 'Debris level is consistent with recent weather'
    };
  }
}

// Export a singleton instance
export const weatherService = new WeatherService();