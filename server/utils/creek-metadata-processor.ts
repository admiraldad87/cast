import fetch from 'node-fetch';
import { logger } from './logger';

// USGS API base URL for retrieving creek data
const USGS_API_BASE_URL = 'https://waterservices.usgs.gov/nwis/iv/';

/**
 * Fetches and processes creek metadata from the USGS API
 * 
 * @param usgsId The USGS site ID for the creek
 * @returns Processed metadata or null if there was an error
 */
export async function getCreekMetadata(usgsId: string) {
  try {
    logger.debug(`Fetching metadata for creek USGS ID: ${usgsId}`);
    
    // Build the URL with appropriate parameters
    const params = new URLSearchParams({
      format: 'json',
      sites: usgsId,
      parameterCd: '00060,00065', // 00060 = discharge/flow, 00065 = gauge height/depth
      period: 'P7D' // Last 7 days of data
    });
    
    const apiUrl = `${USGS_API_BASE_URL}?${params.toString()}`;
    
    // Make the API request
    logger.debug(`Making API request to: ${apiUrl}`);
    const response = await fetch(apiUrl);
    
    if (!response.ok) {
      logger.warn(`USGS API request failed for creek ${usgsId}: ${response.status} ${response.statusText}`);
      return null;
    }
    
    // Parse the response data
    const data = await response.json();
    logger.debug(`Successfully fetched metadata for creek ${usgsId}`);
    
    return data;
  } catch (error) {
    logger.error(`Error fetching creek metadata for USGS ID ${usgsId}:`, error);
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
    
    // Look for the depth/gauge height series
    const depthSeries = metadata.value.timeSeries.find((series: any) => {
      const variableName = series?.variable?.variableName?.toLowerCase() || '';
      return variableName.includes('gauge height') || 
             variableName.includes('depth') ||
             variableName.includes('stage');
    });
    
    if (!depthSeries?.values?.[0]?.value) {
      return null;
    }
    
    // Get the most recent value
    const values = depthSeries.values[0].value;
    if (!values || values.length === 0) {
      return null;
    }
    
    // Sort by dateTime in descending order and get the first one
    const sortedValues = [...values].sort((a, b) => {
      return new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime();
    });
    
    return sortedValues[0]?.value || null;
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
    
    // Look for the flow/discharge series
    const flowSeries = metadata.value.timeSeries.find((series: any) => {
      const variableName = series?.variable?.variableName?.toLowerCase() || '';
      return variableName.includes('discharge') || variableName.includes('flow');
    });
    
    if (!flowSeries?.values?.[0]?.value) {
      return null;
    }
    
    // Get the most recent value
    const values = flowSeries.values[0].value;
    if (!values || values.length === 0) {
      return null;
    }
    
    // Sort by dateTime in descending order and get the first one
    const sortedValues = [...values].sort((a, b) => {
      return new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime();
    });
    
    return sortedValues[0]?.value || null;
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
  // If either value is missing, we can't determine normalcy
  if (!currentValue || !baselineValue) {
    return false;
  }
  
  try {
    // Convert string values to numbers
    const current = parseFloat(currentValue);
    const baseline = parseFloat(baselineValue);
    
    // Calculate the allowed range
    const toleranceAmount = (baseline * tolerance) / 100;
    const lowerBound = baseline - toleranceAmount;
    const upperBound = baseline + toleranceAmount;
    
    // Check if current value is within the normal range
    return current >= lowerBound && current <= upperBound;
  } catch (error) {
    logger.error('Error comparing values for normal range:', error);
    return false;
  }
}