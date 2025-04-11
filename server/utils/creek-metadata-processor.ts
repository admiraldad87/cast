import { logger } from './logger';
import fetch from 'node-fetch';

/**
 * Fetches and processes creek metadata from the USGS API
 * 
 * @param usgsId The USGS site ID for the creek
 * @returns Processed metadata or null if there was an error
 */
export async function getCreekMetadata(usgsId: string) {
  try {
    logger.info(`Fetching metadata for creek with USGS ID: ${usgsId}`);
    
    // USGS API URL for instantaneous values
    const apiUrl = `https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${usgsId}&parameterCd=00060,00065&siteStatus=all`;
    
    const response = await fetch(apiUrl);
    
    if (!response.ok) {
      logger.error(`USGS API returned ${response.status} for creek ${usgsId}`);
      return null;
    }
    
    const data = await response.json();
    
    // Process and return the metadata
    logger.info(`Successfully retrieved metadata for creek ${usgsId}`);
    
    return data;
  } catch (error) {
    logger.error(`Error fetching metadata for creek ${usgsId}:`, error);
    return null;
  }
}

/**
 * Extracts the latest depth value from creek metadata
 * 
 * @param metadata The creek metadata object from USGS API
 * @returns The latest depth value or null if not found
 */
export function extractDepthValue(metadata: any): string | null {
  try {
    if (!metadata?.value?.timeSeries) {
      return null;
    }
    
    // Find the time series that contains depth information
    const depthSeries = metadata.value.timeSeries.find((series: any) => {
      const variableName = series.variable?.variableName?.toLowerCase() || '';
      return variableName.includes('gauge height') || 
             variableName.includes('depth') || 
             variableName.includes('stage');
    });
    
    if (!depthSeries || !depthSeries.values || !depthSeries.values[0] || !depthSeries.values[0].value) {
      return null;
    }
    
    // Get the latest value
    const latestValue = depthSeries.values[0].value[0]?.value;
    return latestValue || null;
    
  } catch (error) {
    logger.error('Error extracting depth value from metadata:', error);
    return null;
  }
}

/**
 * Extracts the latest flow value from creek metadata
 * 
 * @param metadata The creek metadata object from USGS API
 * @returns The latest flow value or null if not found
 */
export function extractFlowValue(metadata: any): string | null {
  try {
    if (!metadata?.value?.timeSeries) {
      return null;
    }
    
    // Find the time series that contains flow information
    const flowSeries = metadata.value.timeSeries.find((series: any) => {
      const variableName = series.variable?.variableName?.toLowerCase() || '';
      return variableName.includes('flow') || variableName.includes('discharge');
    });
    
    if (!flowSeries || !flowSeries.values || !flowSeries.values[0] || !flowSeries.values[0].value) {
      return null;
    }
    
    // Get the latest value
    const latestValue = flowSeries.values[0].value[0]?.value;
    return latestValue || null;
    
  } catch (error) {
    logger.error('Error extracting flow value from metadata:', error);
    return null;
  }
}

/**
 * Compares current value with baseline to determine if conditions are normal
 * 
 * @param currentValue The current value as a string
 * @param baselineValue The baseline value as a string
 * @param tolerance The percentage tolerance (default 15%)
 * @returns Boolean indicating if the current value is within normal range
 */
export function isWithinNormalRange(
  currentValue: string | null, 
  baselineValue: string | null, 
  tolerance: number = 15
): boolean {
  if (!currentValue || !baselineValue) {
    return false;
  }
  
  try {
    const current = parseFloat(currentValue);
    const baseline = parseFloat(baselineValue);
    
    if (isNaN(current) || isNaN(baseline)) {
      return false;
    }
    
    // Calculate the acceptable range based on tolerance percentage
    const toleranceAmount = baseline * (tolerance / 100);
    const lowerBound = baseline - toleranceAmount;
    const upperBound = baseline + toleranceAmount;
    
    // Check if current value is within the normal range
    return current >= lowerBound && current <= upperBound;
    
  } catch (error) {
    logger.error('Error comparing values for normal range check:', error);
    return false;
  }
}