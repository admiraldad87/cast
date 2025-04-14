import { 
  CloudSunIcon, 
  CloudRainIcon, 
  SunIcon, 
  CloudIcon, 
  CloudLightningIcon,
  AlertTriangleIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  MinusIcon,
  DropletIcon,
  Waves
} from 'lucide-react';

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

// Water level condition types
export type WaterCondition = 'dry' | 'low' | 'normal' | 'high' | 'flood' | 'dangerous' | 'unknown';

// Trend direction
export type TrendDirection = 'rising' | 'falling' | 'stable' | 'unknown';

// Weather condition types - these are kept for backward compatibility but will be phased out
export type WeatherCondition = 'sunny' | 'partly-cloudy' | 'cloudy' | 'rainy' | 'stormy' | 'unknown';

// Map legacy weather conditions to new water conditions (for backward compatibility)
export function mapWeatherToWaterCondition(condition: WeatherCondition): WaterCondition {
  switch (condition) {
    case 'sunny': return 'low';
    case 'partly-cloudy': return 'normal';
    case 'cloudy': return 'normal';
    case 'rainy': return 'high';
    case 'stormy': return 'flood';
    case 'unknown': return 'unknown';
  }
}

/**
 * Detects if water level is rising, falling, or stable based on time series data
 */
export function getWaterLevelTrend(metadata: CreekMetadata): TrendDirection {
  if (!metadata?.value?.timeSeries) {
    return 'unknown';
  }
  
  // Find the gage height time series
  const gageHeightSeries = metadata.value.timeSeries.find(series => 
    series.name.includes(':00065:')
  );
  
  // If no gage height, try flow
  const flowSeries = metadata.value.timeSeries.find(series => 
    series.name.includes(':00060:')
  );
  
  const series = gageHeightSeries || flowSeries;
  
  if (!series || !series.values?.[0]?.value || series.values[0].value.length < 2) {
    return 'unknown';
  }
  
  // Get the most recent values (at least 2 readings to determine a trend)
  const values = series.values[0].value;
  
  // Ensure we have at least 2 readings
  if (values.length < 2) {
    return 'unknown';
  }
  
  // Sort by datetime (newest first)
  const sortedValues = [...values].sort((a, b) => 
    new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime()
  );
  
  // Get the two most recent valid readings
  const validValues = sortedValues
    .filter(v => !isNaN(parseFloat(v.value)) && v.value !== '-999999')
    .slice(0, 2);
  
  if (validValues.length < 2) {
    return 'unknown';
  }
  
  const currentValue = parseFloat(validValues[0].value);
  const previousValue = parseFloat(validValues[1].value);
  
  // Calculate the time difference between readings
  const currentTime = new Date(validValues[0].dateTime).getTime();
  const previousTime = new Date(validValues[1].dateTime).getTime();
  const hoursDifference = (currentTime - previousTime) / (1000 * 60 * 60);
  
  // If readings are more than 24 hours apart, consider as unknown
  if (hoursDifference > 24) {
    return 'unknown';
  }
  
  // Calculate the percent change
  const change = currentValue - previousValue;
  const percentChange = (change / previousValue) * 100;
  
  // If change is very minimal, consider as stable
  if (Math.abs(percentChange) < 2) {
    return 'stable';
  }
  
  return change > 0 ? 'rising' : 'falling';
}

/**
 * Determines the water condition based on creek data
 */
export function getCreekWaterCondition(metadata: CreekMetadata, baseline: { 
  baselineDepth?: number | null, 
  baselineFlow?: number | null 
} = {}): WaterCondition {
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
  
  // IMPORTANT: Check for dangerous conditions first
  // These need to stand out visually as they represent safety hazards
  
  // Dangerous water level if more than 3x baseline
  if ((relativeFlow !== null && relativeFlow > 3) || 
      (relativeDepth !== null && relativeDepth > 3)) {
    return 'dangerous';
  }
  
  // Determine condition based on relative values or absolute values as fallback
  if (relativeFlow !== null) {
    if (relativeFlow < 0.3) return 'dry';
    if (relativeFlow < 0.6) return 'low';
    if (relativeFlow < 1.2) return 'normal';
    if (relativeFlow < 2) return 'high';
    return 'flood';
  } 
  else if (relativeDepth !== null) {
    if (relativeDepth < 0.3) return 'dry';
    if (relativeDepth < 0.6) return 'low';
    if (relativeDepth < 1.2) return 'normal';
    if (relativeDepth < 2) return 'high';
    return 'flood';
  }
  // Fallback to absolute values
  else if (flowValue !== null) {
    if (flowValue < FLOW_THRESHOLDS.LOW) return 'low';
    if (flowValue < FLOW_THRESHOLDS.MEDIUM) return 'normal';
    if (flowValue < FLOW_THRESHOLDS.HIGH) return 'high';
    if (flowValue < FLOW_THRESHOLDS.FLOOD) return 'flood';
    return 'dangerous';
  }
  else if (depthValue !== null) {
    if (depthValue < DEPTH_THRESHOLDS.LOW) return 'low';
    if (depthValue < DEPTH_THRESHOLDS.MEDIUM) return 'normal';
    if (depthValue < DEPTH_THRESHOLDS.HIGH) return 'high';
    if (depthValue < DEPTH_THRESHOLDS.FLOOD) return 'flood';
    return 'dangerous';
  }
  
  return 'unknown';
}

/**
 * Get the appropriate icon component based on water condition
 */
export function getWaterConditionIcon(condition: WaterCondition) {
  switch (condition) {
    case 'dry':
      return DropletIcon;  // Empty droplet
    case 'low':
      return DropletIcon;  // Partially filled
    case 'normal':
      return DropletIcon;  // Filled
    case 'high':
      return Waves;        // Waves for high water
    case 'flood':
      return CloudRainIcon; // Heavy rain
    case 'dangerous':
      return AlertTriangleIcon; // Alert for dangerous conditions
    default:
      return DropletIcon;
  }
}

/**
 * Get the appropriate icon component for trend direction
 */
export function getTrendDirectionIcon(trend: TrendDirection) {
  switch (trend) {
    case 'rising':
      return ArrowUpIcon;
    case 'falling':
      return ArrowDownIcon;
    case 'stable':
      return MinusIcon;
    default:
      return null;
  }
}

/**
 * Get a text description of the water condition
 */
export function getWaterConditionDescription(
  condition: WaterCondition, 
  trend: TrendDirection,
  flowValue?: number | null,
  depthValue?: number | null,
  baselineFlow?: number | null,
  baselineDepth?: number | null,
  metadata?: any // Accept metadata to get units
): string {
  // Build description including measurement data if available
  let description = '';
  
  // Get units from metadata if available, or use defaults
  const depthUnit = metadata?.baselineUnits?.depth || 'ft';
  const flowUnit = metadata?.baselineUnits?.flow || 'cfs';
  
  switch (condition) {
    case 'dry':
      description = 'Very low water level, may be difficult to navigate';
      break;
    case 'low':
      description = 'Lower than normal water level, potentially exposing obstacles';
      break;
    case 'normal':
      description = 'Normal water level, typical conditions for this location';
      break;
    case 'high':
      description = 'Higher than normal water level, increased current';
      break;
    case 'flood':
      description = 'Flood conditions, water overflowing banks, strong currents';
      break;
    case 'dangerous':
      description = 'DANGEROUS HIGH WATER - Extremely dangerous conditions, avoid this area';
      break;
    default:
      description = 'Water conditions unknown';
  }
  
  // Add trend info
  if (trend === 'rising') {
    description += '. Water level is rising';
  } else if (trend === 'falling') {
    description += '. Water level is falling';
  } else if (trend === 'stable') {
    description += '. Water level is stable';
  }
  
  // Add measurement details if available
  if (depthValue !== null && depthValue !== undefined) {
    description += `. Current depth: ${depthValue.toFixed(1)} ${depthUnit}`;
    
    if (baselineDepth !== null && baselineDepth !== undefined) {
      const baselineDepthNum = parseFloat(String(baselineDepth));
      description += ` (normal: ${baselineDepthNum.toFixed(1)} ${depthUnit})`;
    }
  }
  
  if (flowValue !== null && flowValue !== undefined) {
    if (depthValue !== null && depthValue !== undefined) description += '.';
    description += ` Current flow: ${flowValue.toFixed(0)} ${flowUnit}`;
    
    if (baselineFlow !== null && baselineFlow !== undefined) {
      const baselineFlowNum = parseFloat(String(baselineFlow));
      description += ` (normal: ${baselineFlowNum.toFixed(0)} ${flowUnit})`;
    }
  }
  
  return description;
}

// LEGACY FUNCTIONS - Kept for backward compatibility
// These will be phased out in future releases

/**
 * Determines a visual "weather" condition based on creek data
 * 
 * @deprecated Use getCreekWaterCondition instead
 */
export function getCreekWeatherCondition(metadata: CreekMetadata, baseline: { 
  baselineDepth?: number | null, 
  baselineFlow?: number | null 
} = {}): WeatherCondition {
  // Convert the water condition to a weather condition for backward compatibility
  const waterCondition = getCreekWaterCondition(metadata, baseline);
  
  switch (waterCondition) {
    case 'dry': return 'sunny';
    case 'low': return 'sunny';
    case 'normal': return 'partly-cloudy';
    case 'high': return 'rainy';
    case 'flood': return 'stormy';
    case 'dangerous': return 'stormy';
    case 'unknown': return 'unknown';
    default: return 'unknown';
  }
}

/**
 * Get the appropriate icon component based on legacy weather condition
 * 
 * @deprecated Use getWaterConditionIcon instead
 */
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

/**
 * Get a text description of the legacy weather condition
 * 
 * @deprecated Use getWaterConditionDescription instead
 */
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