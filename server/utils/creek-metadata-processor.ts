/**
 * Creek Metadata Processor
 *
 * This module handles fetching, parsing, and extracting data from USGS API responses
 * to provide standardized creek data for baseline calculations and other features.
 */

import fetch from "node-fetch";
import { db } from "@db";
import { creeks } from "@db/schema";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

// Type definitions for USGS API responses
export interface USGSApiResponse {
  value?: {
    timeSeries?: TimeSeriesData[];
  };
  cached?: boolean; // Added to indicate cached data
}

export interface TimeSeriesData {
  variable?: {
    variableName?: string;
    variableDescription?: string;
    unit?: {
      unitCode?: string;
    };
  };
  values?: {
    value?: {
      value?: string;
      dateTime?: string;
    }[];
  }[];
}

// Cache item with expiry time
interface CacheItem {
  data: USGSApiResponse;
  expiry: number;
  hourlyCache?: {
    data: USGSApiResponse;
    timestamp: number;
  };
}

const HOUR_IN_MS = 3600000; // 1 hour in milliseconds
const CACHE_TTL = HOUR_IN_MS; // Cache TTL set to 1 hour
const metadataCache = new Map<string, CacheItem>();

/**
 * Fetches creek metadata from USGS API
 * @param usgsId The USGS station ID
 * @param options Optional parameters
 * @param options.forceRefresh Force a refresh from USGS API, bypassing cache
 * @returns Parsed metadata from USGS API
 */
export async function fetchCreekMetadata(
  usgsId: string,
  options: { forceRefresh?: boolean } = {},
): Promise<USGSApiResponse> {
  try {
    const now = Date.now();
    // We're always forcing a refresh now - cache is completely disabled
    const forceRefresh = true;

    // Log that we're fetching fresh data
    logger.info(`Fetching fresh data for creek ${usgsId}, caching disabled`);

    // Clear any existing cache entry for this creek to ensure no stale data
    if (metadataCache.has(usgsId)) {
      metadataCache.delete(usgsId);
    }

    let apiUrl = `https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${usgsId}&parameterCd=00060,00065&period=PT1H`;

    logger.info(`Fetching hourly metadata for creek ${usgsId} from USGS API`);
    let response = await fetch(apiUrl);
    let data = await response.json() as USGSApiResponse;

    // Get existing cache
    const existingCache = metadataCache.get(usgsId);
    
    // If we have valid current data, store it as hourly cache
    if (data?.value?.timeSeries?.[0]?.values?.[0]?.value?.length) {
      if (existingCache?.data) {
        existingCache.hourlyCache = {
          data: existingCache.data,
          timestamp: now
        };
      }
    } else {
      // Fall back to daily data if hourly not available
      logger.warn(`No hourly data available for creek ${usgsId}, falling back to daily data`);
      apiUrl = `https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${usgsId}&parameterCd=00060,00065&period=P1D`;
      response = await fetch(apiUrl);
      const dailyData = await response.json();
      // Safely cast and set cached property
      data = dailyData as USGSApiResponse;
      data.cached = true;
    }

    // Store new data in cache
    metadataCache.set(usgsId, {
      data,
      expiry: now + HOUR_IN_MS,
      hourlyCache: existingCache?.hourlyCache
    });


    // Cache the metadata with expiry time
    metadataCache.set(usgsId, {
      data,
      expiry: now + CACHE_TTL,
    });

    return data;
  } catch (error) {
    logger.error(`Error fetching metadata for creek ${usgsId}:`, error);
    throw error;
  }
}

/**
 * Refreshes metadata for a specific creek and stores it in the database
 * @param creekId The database ID of the creek
 * @param options Optional parameters
 * @param options.skipNotifications Skip sending notifications for this update
 * @returns Updated creek with metadata
 */
export async function refreshCreekMetadata(creekId: number, options: { skipNotifications?: boolean } = {}) {
  try {
    // Get the creek from the database with its current metadata
    const [creek] = await db
      .select()
      .from(creeks)
      .where(eq(creeks.id, creekId));

    if (!creek) {
      throw new Error(`Creek with ID ${creekId} not found`);
    }

    // Save the original metadata for comparison
    const originalMetadata = creek.metadata || {};
    
    // Extract the original values for comparison
    const originalFlowValue = extractCurrentFlowValue(originalMetadata);
    const originalDepthValue = extractCurrentDepthValue(originalMetadata);
    
    // Fetch fresh metadata from USGS API with force refresh to bypass cache
    const newMetadata = await fetchCreekMetadata(creek.usgsId, {
      forceRefresh: true,
    });

    // Extract the new values for comparison
    const newFlowValue = extractCurrentFlowValue(newMetadata);
    const newDepthValue = extractCurrentDepthValue(newMetadata);

    // Update the creek record with the new metadata
    // Also update lastUpdated to ensure proper sorting and display of recently updated creeks
    const now = new Date();
    const [updatedCreek] = await db
      .update(creeks)
      .set({
        metadata: newMetadata,
        lastUpdated: now, // Update lastUpdated timestamp when metadata is refreshed
      })
      .where(eq(creeks.id, creekId))
      .returning();

    logger.info(
      `Metadata refreshed for creek ${creek.usgsId} (${creek.name}), lastUpdated set to: ${now.toISOString()}`,
    );

    // Check if we need to send notifications about changes
    if (!options.skipNotifications) {
      try {
        // Import the notification function dynamically to avoid circular dependencies
        const { sendCreekUpdateNotifications } = await import('./websocket-manager');
        
        // Check if flow value has changed significantly (more than 5%)
        if (
          originalFlowValue !== null && 
          newFlowValue !== null && 
          Math.abs((Number(newFlowValue) - Number(originalFlowValue)) / Number(originalFlowValue)) > 0.05
        ) {
          logger.info(`Significant flow change detected for creek ${creek.name}: ${originalFlowValue} -> ${newFlowValue}`);
          await sendCreekUpdateNotifications(creekId, 'flow', originalFlowValue, newFlowValue);
        }
        
        // Check if depth value has changed significantly (more than 0.5 feet)
        if (
          originalDepthValue !== null && 
          newDepthValue !== null && 
          Math.abs(Number(newDepthValue) - Number(originalDepthValue)) > 0.5
        ) {
          logger.info(`Significant depth change detected for creek ${creek.name}: ${originalDepthValue} -> ${newDepthValue}`);
          await sendCreekUpdateNotifications(creekId, 'height', originalDepthValue, newDepthValue);
        }
      } catch (notificationError) {
        // Log but don't fail if notifications can't be sent
        logger.error(`Error sending creek update notifications for creek ${creekId}:`, notificationError);
      }
    }

    return updatedCreek;
  } catch (error) {
    logger.error(`Error refreshing creek metadata for ID ${creekId}:`, error);
    throw error;
  }
}

/**
 * Extracts the current flow value from creek metadata
 * @param metadata The creek metadata from USGS API
 * @returns The current flow value or null if not available
 */
export function extractCurrentFlowValue(metadata: USGSApiResponse | null): string | null {
  if (!metadata?.value?.timeSeries) {
    return null;
  }

  try {
    // Find the time series for discharge (flow)
    const flowTimeSeries = metadata.value.timeSeries.find(
      (ts) =>
        ts.variable?.variableName?.toLowerCase().includes("discharge") ||
        ts.variable?.variableDescription?.toLowerCase().includes("discharge") ||
        ts.variable?.variableDescription?.toLowerCase().includes("flow"),
    );

    if (
      !flowTimeSeries ||
      !flowTimeSeries.values ||
      !flowTimeSeries.values[0]?.value ||
      !flowTimeSeries.values[0].value[0]?.value
    ) {
      return null;
    }

    // Return the most recent flow value
    return flowTimeSeries.values[0].value[0].value;
  } catch (error) {
    logger.error("Error extracting current flow value from metadata:", error);
    return null;
  }
}

/**
 * Extracts the current depth value from creek metadata
 * @param metadata The creek metadata from USGS API
 * @returns The current depth value or null if not available
 */
export function extractCurrentDepthValue(metadata: USGSApiResponse | null): string | null {
  if (!metadata?.value?.timeSeries) {
    return null;
  }

  try {
    // Find the time series for gage height (depth)
    const depthTimeSeries = metadata.value.timeSeries.find(
      (ts) =>
        ts.variable?.variableName?.toLowerCase().includes("gage height") ||
        ts.variable?.variableDescription?.toLowerCase().includes("gage height") ||
        ts.variable?.variableDescription?.toLowerCase().includes("stage") ||
        ts.variable?.variableDescription?.toLowerCase().includes("height")
    );

    if (
      !depthTimeSeries ||
      !depthTimeSeries.values ||
      !depthTimeSeries.values[0]?.value ||
      !depthTimeSeries.values[0].value[0]?.value
    ) {
      return null;
    }

    // Return the most recent depth value
    return depthTimeSeries.values[0].value[0].value;
  } catch (error) {
    logger.error("Error extracting current depth value from metadata:", error);
    return null;
  }
}

/**
 * Extracts flow values from creek metadata
 * @param metadata The creek metadata from USGS API
 * @returns Array of flow values as strings
 */
export function extractFlowValues(metadata: USGSApiResponse | null): string[] {
  if (!metadata?.value?.timeSeries) {
    return [];
  }

  try {
    // Find the time series for discharge (flow)
    const flowTimeSeries = metadata.value.timeSeries.find(
      (ts) =>
        ts.variable?.variableName?.toLowerCase().includes("discharge") ||
        ts.variable?.variableDescription?.toLowerCase().includes("discharge") ||
        ts.variable?.variableDescription?.toLowerCase().includes("flow"),
    );

    if (
      !flowTimeSeries ||
      !flowTimeSeries.values ||
      !flowTimeSeries.values[0]?.value
    ) {
      return [];
    }

    // Extract the flow values
    return flowTimeSeries.values[0].value
      .filter((v) => v.value !== undefined)
      .map((v) => v.value as string);
  } catch (error) {
    logger.error("Error extracting flow values from metadata:", error);
    return [];
  }
}

/**
 * Extracts historical flow values and dates from a year-long dataset
 * @param metadata The historical creek metadata from USGS API
 * @returns Array of objects with value and date properties
 */
export function extractHistoricalFlowValues(metadata: USGSApiResponse | null): Array<{value: number, date: string}> {
  if (!metadata?.value?.timeSeries) {
    return [];
  }

  try {
    // Find the time series for discharge (flow)
    const flowTimeSeries = metadata.value.timeSeries.find(
      (ts) =>
        ts.variable?.variableName?.toLowerCase().includes("discharge") ||
        ts.variable?.variableDescription?.toLowerCase().includes("discharge") ||
        ts.variable?.variableDescription?.toLowerCase().includes("flow"),
    );

    if (
      !flowTimeSeries ||
      !flowTimeSeries.values ||
      !flowTimeSeries.values[0]?.value
    ) {
      return [];
    }

    // Extract the flow values with their dates
    return flowTimeSeries.values[0].value
      .filter((v) => v.value !== undefined && v.dateTime !== undefined)
      .map((v) => ({
        value: parseFloat(v.value as string),
        date: v.dateTime as string
      }))
      .filter(item => !isNaN(item.value)); // Filter out any NaN values
  } catch (error) {
    logger.error("Error extracting historical flow values from metadata:", error);
    return [];
  }
}

/**
 * Extracts depth values from creek metadata
 * @param metadata The creek metadata from USGS API
 * @returns Array of depth values as strings
 */
export function extractDepthValues(metadata: USGSApiResponse | null): string[] {
  if (!metadata?.value?.timeSeries) {
    return [];
  }

  try {
    // Find the time series for gage height (depth)
    const depthTimeSeries = metadata.value.timeSeries.find(
      (ts) =>
        ts.variable?.variableName?.toLowerCase().includes("gage height") ||
        ts.variable?.variableDescription
          ?.toLowerCase()
          .includes("gage height") ||
        ts.variable?.variableDescription?.toLowerCase().includes("depth"),
    );

    if (
      !depthTimeSeries ||
      !depthTimeSeries.values ||
      !depthTimeSeries.values[0]?.value
    ) {
      return [];
    }

    // Extract the depth values
    return depthTimeSeries.values[0].value
      .filter((v) => v.value !== undefined)
      .map((v) => v.value as string);
  } catch (error) {
    logger.error("Error extracting depth values from metadata:", error);
    return [];
  }
}

/**
 * Extracts historical depth values and dates from a year-long dataset
 * @param metadata The historical creek metadata from USGS API
 * @returns Array of objects with value and date properties
 */
export function extractHistoricalDepthValues(metadata: USGSApiResponse | null): Array<{value: number, date: string}> {
  if (!metadata?.value?.timeSeries) {
    return [];
  }

  try {
    // Find the time series for gage height (depth)
    const depthTimeSeries = metadata.value.timeSeries.find(
      (ts) =>
        ts.variable?.variableName?.toLowerCase().includes("gage height") ||
        ts.variable?.variableDescription
          ?.toLowerCase()
          .includes("gage height") ||
        ts.variable?.variableDescription?.toLowerCase().includes("stage") ||
        ts.variable?.variableDescription?.toLowerCase().includes("height")
    );

    if (
      !depthTimeSeries ||
      !depthTimeSeries.values ||
      !depthTimeSeries.values[0]?.value
    ) {
      return [];
    }

    // Extract the depth values with their dates
    return depthTimeSeries.values[0].value
      .filter((v) => v.value !== undefined && v.dateTime !== undefined)
      .map((v) => ({
        value: parseFloat(v.value as string),
        date: v.dateTime as string
      }))
      .filter(item => !isNaN(item.value)); // Filter out any NaN values
  } catch (error) {
    logger.error("Error extracting historical depth values from metadata:", error);
    return [];
  }
}

/**
 * Gets the unit for flow measurements
 * @param metadata The creek metadata from USGS API
 * @returns Flow unit string (e.g., "cfs")
 */
export function getFlowUnit(metadata: USGSApiResponse | null): string {
  if (!metadata?.value?.timeSeries) {
    return "cfs"; // Default unit
  }

  try {
    // Find the time series for discharge (flow)
    const flowTimeSeries = metadata.value.timeSeries.find(
      (ts) =>
        ts.variable?.variableName?.toLowerCase().includes("discharge") ||
        ts.variable?.variableDescription?.toLowerCase().includes("discharge") ||
        ts.variable?.variableDescription?.toLowerCase().includes("flow"),
    );

    return flowTimeSeries?.variable?.unit?.unitCode || "cfs";
  } catch (error) {
    logger.error("Error extracting flow unit from metadata:", error);
    return "cfs"; // Default unit
  }
}

/**
 * Gets the unit for depth measurements
 * @param metadata The creek metadata from USGS API
 * @returns Depth unit string (e.g., "ft")
 */
export function getDepthUnit(metadata: USGSApiResponse | null): string {
  if (!metadata?.value?.timeSeries) {
    return "ft"; // Default unit
  }

  try {
    // Find the time series for gage height (depth)
    const depthTimeSeries = metadata.value.timeSeries.find(
      (ts) =>
        ts.variable?.variableName?.toLowerCase().includes("gage height") ||
        ts.variable?.variableDescription
          ?.toLowerCase()
          .includes("gage height") ||
        ts.variable?.variableDescription?.toLowerCase().includes("depth"),
    );

    return depthTimeSeries?.variable?.unit?.unitCode || "ft";
  } catch (error) {
    logger.error("Error extracting depth unit from metadata:", error);
    return "ft"; // Default unit
  }
}

/**
 * Clears the metadata cache to force fresh fetches
 */
export function clearMetadataCache() {
  metadataCache.clear();
  logger.info(
    "Creek metadata cache cleared, will fetch fresh data from USGS API",
  );
}

/**
 * Fetches one year of historical data for a creek from USGS API
 * This is used for calculating true baselines based on long-term data
 * 
 * @param usgsId The USGS station ID
 * @param parameterCd The parameter code(s) to fetch (default: 00060,00065 for flow and depth)
 * @returns Promise resolving to the historical data
 */
export async function fetchOneYearHistoricalData(
  usgsId: string,
  parameterCd: string = '00060,00065'
): Promise<USGSApiResponse> {
  try {
    logger.info(`Fetching one year historical data for creek ${usgsId}`);
    
    // Calculate date range for the past year (365 days)
    const endDate = new Date();
    const startDate = new Date();
    startDate.setFullYear(endDate.getFullYear() - 1); // Go back one year
    
    // Format dates for USGS API (YYYY-MM-DD)
    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];
    
    // Construct USGS API URL with date range
    // Using startDT and endDT params instead of period for a precise time range
    const apiUrl = `https://waterservices.usgs.gov/nwis/dv/?format=json&sites=${usgsId}&parameterCd=${parameterCd}&startDT=${startDateStr}&endDT=${endDateStr}`;
    
    logger.info(`Fetching one year historical data for creek ${usgsId} from ${startDateStr} to ${endDateStr}`);
    
    // Fetch data from USGS API
    const response = await fetch(apiUrl);
    
    if (!response.ok) {
      throw new Error(`USGS API returned status ${response.status} for creek ${usgsId}`);
    }
    
    // Check if we have time series data first with a basic object
    const responseData = await response.json();
    const emptyResponse: USGSApiResponse = { value: { timeSeries: [] } };
    
    // Type guard to ensure responseData has the correct structure
    if (!responseData || 
        typeof responseData !== 'object' || 
        !('value' in responseData) || 
        !responseData.value || 
        typeof responseData.value !== 'object' ||
        !('timeSeries' in responseData.value) ||
        !Array.isArray(responseData.value.timeSeries) ||
        responseData.value.timeSeries.length === 0) {
      logger.warn(`No historical data available for creek ${usgsId}`);
      return emptyResponse;
    }
    
    // Now we know the data has the right structure, cast it
    return responseData as USGSApiResponse;
  } catch (error) {
    logger.error(`Error fetching one year historical data for creek ${usgsId}:`, error);
    throw error;
  }
}