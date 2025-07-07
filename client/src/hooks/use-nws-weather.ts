import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

interface HourlyForecast {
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

interface WeatherAlert {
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

interface NWSWeatherData {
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

interface WeatherResponse {
  success: boolean;
  data: NWSWeatherData;
  metadata: {
    totalPeriods: number;
    alertCount: number;
    source: string;
    gridPoint: {
      office: string;
      gridX: number;
      gridY: number;
    };
    coordinates: {
      latitude: number;
      longitude: number;
    };
  };
}

/**
 * Hook to fetch 3-day hourly weather forecast from National Weather Service
 */
export function useNWSWeather(latitude: number, longitude: number, hours = 72) {
  return useQuery<WeatherResponse>({
    queryKey: ['nws-weather', latitude, longitude, hours],
    queryFn: async () => {
      const params = new URLSearchParams({
        lat: latitude.toString(),
        lon: longitude.toString(),
        hours: hours.toString()
      });
      
      const response = await apiRequest(`/api/weather/forecast/hourly?${params.toString()}`);
      console.log('NWS Weather API Response:', response);
      return response;
    },
    enabled: !!(latitude && longitude),
    staleTime: 30 * 60 * 1000, // 30 minutes
    refetchInterval: 30 * 60 * 1000, // Refetch every 30 minutes
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000)
  });
}

/**
 * Hook to fetch weather alerts only
 */
export function useWeatherAlerts(latitude: number, longitude: number) {
  return useQuery<{
    success: boolean;
    alerts: WeatherAlert[];
    metadata: {
      alertCount: number;
      coordinates: {
        latitude: number;
        longitude: number;
      };
      source: string;
    };
  }>({
    queryKey: ['weather-alerts', latitude, longitude],
    queryFn: async () => {
      const params = new URLSearchParams({
        lat: latitude.toString(),
        lon: longitude.toString()
      });
      
      const response = await apiRequest(`/api/weather/alerts?${params.toString()}`);
      return response;
    },
    enabled: !!(latitude && longitude),
    staleTime: 10 * 60 * 1000, // 10 minutes
    refetchInterval: 10 * 60 * 1000, // Refetch every 10 minutes for alerts
    retry: 3
  });
}

/**
 * Hook to fetch daily grouped weather forecast
 */
export function useDailyWeather(latitude: number, longitude: number) {
  return useQuery<{
    success: boolean;
    data: {
      forecast: Record<string, HourlyForecast[]>;
      alerts: WeatherAlert[];
    };
    metadata: {
      days: number;
      totalPeriods: number;
      alertCount: number;
      coordinates: {
        latitude: number;
        longitude: number;
      };
      source: string;
    };
  }>({
    queryKey: ['daily-weather', latitude, longitude],
    queryFn: async () => {
      const params = new URLSearchParams({
        lat: latitude.toString(),
        lon: longitude.toString()
      });
      
      const response = await apiRequest(`/api/weather/forecast/daily?${params.toString()}`);
      return response;
    },
    enabled: !!(latitude && longitude),
    staleTime: 30 * 60 * 1000, // 30 minutes
    refetchInterval: 30 * 60 * 1000,
    retry: 3
  });
}