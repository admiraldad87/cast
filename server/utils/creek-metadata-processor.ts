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
      data = await response.json();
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
 * @returns Updated creek with metadata
 */
export async function refreshCreekMetadata(creekId: number) {
  try {
    // Get the creek from the database
    const [creek] = await db
      .select()
      .from(creeks)
      .where(eq(creeks.id, creekId));

    if (!creek) {
      throw new Error(`Creek with ID ${creekId} not found`);
    }

    // Fetch fresh metadata from USGS API with force refresh to bypass cache
    const metadata = await fetchCreekMetadata(creek.usgsId, {
      forceRefresh: true,
    });

    // Update the creek record with the new metadata
    // Also update lastUpdated to ensure proper sorting and display of recently updated creeks
    const now = new Date();
    const [updatedCreek] = await db
      .update(creeks)
      .set({
        metadata,
        lastUpdated: now, // Update lastUpdated timestamp when metadata is refreshed
      })
      .where(eq(creeks.id, creekId))
      .returning();

    logger.info(
      `Metadata refreshed for creek ${creek.usgsId} (${creek.name}), lastUpdated set to: ${now.toISOString()}`,
    );

    return updatedCreek;
  } catch (error) {
    logger.error(`Error refreshing creek metadata for ID ${creekId}:`, error);
    throw error;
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