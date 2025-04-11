import { CloudSunIcon, CloudRainIcon, SunIcon, CloudIcon, CloudLightningIcon } from 'lucide-react';

// Types that match the USGS data structure in creek metadata
type TimeSeriesData = {
  name: string;
  values: Array<{
    value: Array<{
      value: string;
      dateTime: string;
      qualifiers: string[];
    }>;
  }>;
  variable: {
    variableName: string;
    variableDescription: string;
    unit: {
      unitCode: string;
    };
  };
};

type CreekMetadata = {
  value?: {
    timeSeries?: TimeSeriesData[];
  };
} | null;

// Thresholds for determining weather condition
// These thresholds are approximations and can be adjusted
const FLOW_THRESHOLDS = {
  DRY: 0,
  LOW: 50,
  MEDIUM: 500,
  HIGH: 2000,
  FLOOD: 5000
};

const DEPTH_THRESHOLDS = {
  DRY: 0,
  LOW: 1,
  MEDIUM: 3,
  HIGH: 8,
  FLOOD: 15
};

// Weather condition types
export type WeatherCondition = 'sunny' | 'partly-cloudy' | 'cloudy' | 'rainy' | 'stormy' | 'unknown';

/**
 * Determines a visual "weather" condition based on creek data
 * 
 * This doesn't use actual weather data, but instead represents the creek's
 * condition using weather metaphors:
 * - Sunny: Low water level, calm conditions
 * - Partly cloudy: Moderate water level, normal conditions
 * - Cloudy: Higher than normal water level
 * - Rainy: High water level, possible minor flooding
 * - Stormy: Extremely high water levels, flooding conditions
 */
export function getCreekWeatherCondition(metadata: CreekMetadata, baseline: { 
  baselineDepth?: number | null, 
  baselineFlow?: number | null 
} = {}): WeatherCondition {
  if (!metadata?.value?.timeSeries) {
    return 'unknown';
  }
  
  // Extract the flow and gage height measurements
  let flowValue: number | null = null;
  let depthValue: number | null = null;
  
  for (const series of metadata.value.timeSeries) {
    // Look for streamflow (00060) or gage height (00065) data
    if (series.name.includes(':00060:')) {
      const rawValue = series.values?.[0]?.value?.[0]?.value;
      // Check if there's an ice or other qualifier
      const qualifiers = series.values?.[0]?.value?.[0]?.qualifiers || [];
      const hasIce = qualifiers.includes('Ice');
      
      // Skip if the value is invalid (999999 is a common USGS sentinel for invalid data)
      if (rawValue && !isNaN(parseFloat(rawValue)) && rawValue !== '-999999') {
        flowValue = parseFloat(rawValue);
      }
    } 
    else if (series.name.includes(':00065:')) {
      const rawValue = series.values?.[0]?.value?.[0]?.value;
      if (rawValue && !isNaN(parseFloat(rawValue))) {
        depthValue = parseFloat(rawValue);
      }
    }
  }
  
  // If we couldn't get both values, try to determine based on what we have
  if (flowValue === null && depthValue === null) {
    return 'unknown';
  }
  
  // Calculate relative to baseline if available
  const relativeFlow = flowValue && baseline.baselineFlow 
    ? flowValue / baseline.baselineFlow 
    : null;
    
  const relativeDepth = depthValue && baseline.baselineDepth 
    ? depthValue / baseline.baselineDepth 
    : null;
  
  // Determine condition based on relative values or absolute values as fallback
  if (relativeFlow !== null) {
    if (relativeFlow < 0.5) return 'sunny';
    if (relativeFlow < 0.8) return 'partly-cloudy';
    if (relativeFlow < 1.2) return 'cloudy';
    if (relativeFlow < 2) return 'rainy';
    return 'stormy';
  } 
  else if (relativeDepth !== null) {
    if (relativeDepth < 0.5) return 'sunny';
    if (relativeDepth < 0.8) return 'partly-cloudy';
    if (relativeDepth < 1.2) return 'cloudy';
    if (relativeDepth < 2) return 'rainy';
    return 'stormy';
  }
  // Fallback to absolute values
  else if (flowValue !== null) {
    if (flowValue < FLOW_THRESHOLDS.LOW) return 'sunny';
    if (flowValue < FLOW_THRESHOLDS.MEDIUM) return 'partly-cloudy';
    if (flowValue < FLOW_THRESHOLDS.HIGH) return 'cloudy';
    if (flowValue < FLOW_THRESHOLDS.FLOOD) return 'rainy';
    return 'stormy';
  }
  else if (depthValue !== null) {
    if (depthValue < DEPTH_THRESHOLDS.LOW) return 'sunny';
    if (depthValue < DEPTH_THRESHOLDS.MEDIUM) return 'partly-cloudy';
    if (depthValue < DEPTH_THRESHOLDS.HIGH) return 'cloudy';
    if (depthValue < DEPTH_THRESHOLDS.FLOOD) return 'rainy';
    return 'stormy';
  }
  
  return 'unknown';
}

// Get the appropriate icon component based on weather condition
export function getWeatherIcon(condition: WeatherCondition) {
  switch (condition) {
    case 'sunny':
      return SunIcon;
    case 'partly-cloudy':
      return CloudSunIcon;
    case 'cloudy':
      return CloudIcon;
    case 'rainy':
      return CloudRainIcon;
    case 'stormy':
      return CloudLightningIcon;
    default:
      return CloudIcon;
  }
}

// Get a text description of the weather condition
export function getWeatherDescription(condition: WeatherCondition): string {
  switch (condition) {
    case 'sunny':
      return 'Low water level, calm conditions';
    case 'partly-cloudy':
      return 'Moderate water level, normal flow';
    case 'cloudy':
      return 'Higher than normal water level';
    case 'rainy':
      return 'High water level, possible minor flooding';
    case 'stormy':
      return 'Extremely high water levels, flooding conditions';
    default:
      return 'Unknown conditions';
  }
}