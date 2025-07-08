/**
 * Creek Baseline Calculator
 * 
 * This module calculates baseline values for creek depth and flow
 * by analyzing historical data from the USGS API.
 * 
 * Baselines represent the "normal" conditions for a creek and are used
 * to determine when a creek is at normal, high, or low levels.
 */

import { db } from '@db';
import { creeks } from '@db/schema';
import { eq, isNotNull } from 'drizzle-orm';
import {
  refreshCreekMetadata,
  extractDepthValues,
  extractFlowValues,
  extractHistoricalDepthValues,
  extractHistoricalFlowValues,
  fetchOneYearHistoricalData,
  getDepthUnit,
  getFlowUnit,
  USGSApiResponse,
  TimeSeriesData
} from './creek-metadata-processor';
import { logger } from './logger';

// Define a creek with metadata type
interface CreekWithMetadata {
  id: number;
  usgsId: string;
  name: string;
  metadata: {
    value?: {
      timeSeries?: TimeSeriesData[];
    };
    baselineUnits?: {
      depth: string;
      flow: string;
    };
  } | null;
}

/**
 * Calculates baseline values for creek depth and flow by analyzing historical data
 * This function should be run on a daily basis to keep baselines updated
 */
export async function calculateBaselines() {
  try {
    logger.info('Starting baseline calculations for all creeks...');
    
    // Get all creeks with metadata
    const allCreeks = await db
      .select()
      .from(creeks)
      .where(
        // Only process creeks that have metadata (not null)
        isNotNull(creeks.metadata)
      );
    
    logger.info(`Found ${allCreeks.length} creeks with metadata for baseline calculations`);
    
    if (allCreeks.length === 0) {
      logger.warn('No creeks with metadata available for baseline calculations');
      return;
    }
    
    // Process each creek to calculate its baseline
    const results = {
      success: 0,
      failed: 0,
      skipped: 0
    };
    
    for (const creek of allCreeks) {
      try {
        // Cast the creek object to match our expected type
        const creekWithMetadata: CreekWithMetadata = {
          id: creek.id,
          usgsId: creek.usgsId,
          name: creek.name,
          metadata: creek.metadata as CreekWithMetadata['metadata']
        };
        
        await calculateCreekBaseline(creekWithMetadata);
        results.success++;
      } catch (error) {
        logger.error(`Failed to calculate baseline for creek ${creek.usgsId} (${creek.name}):`, error);
        results.failed++;
      }
    }
    
    logger.info(
      `Completed baseline calculations: ` +
      `${results.success} successful, ${results.failed} failed, ${results.skipped} skipped`
    );
    
    return results;
  } catch (error) {
    logger.error('Error in baseline calculation job:', error);
    throw error;
  }
}

/**
 * Calculates long-term baseline values for an individual creek using historical data
 * @param creek The creek to calculate baselines for
 */
async function calculateCreekBaseline(creek: CreekWithMetadata) {
  try {
    logger.debug(`Calculating long-term baseline for creek ${creek.usgsId} (${creek.name})`);
    
    if (!creek.metadata) {
      logger.warn(`Creek ${creek.usgsId} (${creek.name}) has no metadata, skipping baseline calculation`);
      return;
    }
    
    // Fetch one year of historical data for more accurate baseline calculation
    const historicalData = await fetchOneYearHistoricalData(creek.usgsId);
    
    // Extract historical depth and flow values
    const historicalDepthValues = extractHistoricalDepthValues(historicalData);
    const historicalFlowValues = extractHistoricalFlowValues(historicalData);
    
    // Calculate the baseline values from historical data
    const baselineDepthData = calculateHistoricalDepthBaseline(historicalDepthValues);
    const baselineFlowData = calculateHistoricalFlowBaseline(historicalFlowValues);
    
    // Get the units for display
    const depthUnit = getDepthUnit(creek.metadata);
    const flowUnit = getFlowUnit(creek.metadata);
    
    // Format baseline values for storage
    const baselineDepth = baselineDepthData?.mean?.toFixed(2) || null;
    const baselineFlow = baselineFlowData?.mean?.toFixed(2) || null;
    
    // Include additional baseline data in the metadata
    const baselineMetadata = {
      depth: {
        mean: baselineDepthData?.mean?.toFixed(2) || null,
        min: baselineDepthData?.min?.toFixed(2) || null,
        lowNormal: baselineDepthData?.lowNormal?.toFixed(2) || null,
        median: baselineDepthData?.median?.toFixed(2) || null,
        samplesAnalyzed: baselineDepthData?.count || 0,
        originalSamples: baselineDepthData?.originalCount || 0,
        floodValuesFiltered: baselineDepthData?.floodsFiltered || 0
      },
      flow: {
        mean: baselineFlowData?.mean?.toFixed(2) || null,
        min: baselineFlowData?.min?.toFixed(2) || null,
        lowNormal: baselineFlowData?.lowNormal?.toFixed(2) || null,
        median: baselineFlowData?.median?.toFixed(2) || null,
        samplesAnalyzed: baselineFlowData?.count || 0,
        originalSamples: baselineFlowData?.originalCount || 0,
        floodValuesFiltered: baselineFlowData?.floodsFiltered || 0
      },
      calculationMethod: 'historical-1-year-flood-excluded',
      floodFilteringApplied: true,
      dateRange: {
        start: historicalDepthValues.length > 0 ? historicalDepthValues[0].date : null,
        end: historicalDepthValues.length > 0 ? historicalDepthValues[historicalDepthValues.length - 1].date : null
      }
    };
    
    // Update the creek record with the baseline values
    const [updatedCreek] = await db
      .update(creeks)
      .set({
        baselineDepth: baselineDepth,
        baselineFlow: baselineFlow,
        baselineLastUpdated: new Date(),
        // Store units and detailed baseline data in metadata
        metadata: creek.metadata ? {
          ...creek.metadata,
          baselineUnits: {
            depth: depthUnit,
            flow: flowUnit
          },
          baselineData: baselineMetadata
        } : null
      })
      .where(eq(creeks.id, creek.id))
      .returning();
    
    logger.info(
      `Long-term baseline updated for creek ${creek.usgsId} (${creek.name}): ` +
      `depth=${baselineDepth || 'N/A'}${depthUnit} (analyzed ${baselineDepthData?.count || 0} samples, excluded ${baselineDepthData?.floodsFiltered || 0} flood values), ` +
      `flow=${baselineFlow || 'N/A'}${flowUnit} (analyzed ${baselineFlowData?.count || 0} samples, excluded ${baselineFlowData?.floodsFiltered || 0} flood values)`
    );
    
    return updatedCreek;
  } catch (error) {
    logger.error(`Error calculating long-term baseline for creek ${creek.usgsId}:`, error);
    throw error;
  }
}

/**
 * Calculates baseline statistics for historical depth values
 * @param values Array of depth values with dates
 * @returns Object with calculated baseline statistics
 */
function calculateHistoricalDepthBaseline(values: Array<{value: number, date: string}>) {
  if (!values || values.length === 0) {
    return null;
  }
  
  try {
    // Extract just the numeric values
    const numericValues = values.map(v => v.value).filter(v => !isNaN(v));
    
    if (numericValues.length === 0) {
      return null;
    }
    
    // Sort values for calculations
    numericValues.sort((a, b) => a - b);
    
    // Calculate initial statistics to identify flood outliers
    const initialMax = numericValues[numericValues.length - 1];
    const initialMin = numericValues[0];
    const initialRange = initialMax - initialMin;

    // Filter out major flooding events (values in the top 10% of the range)
    // This ensures we exclude extreme outliers that would skew the baseline
    const floodThreshold = initialMin + (initialRange * 0.9); 
    const normalValues = numericValues.filter(value => value <= floodThreshold);
    
    logger.info(`Filtered out ${numericValues.length - normalValues.length} flood values above ${floodThreshold.toFixed(2)}`);
    
    // If we filtered out too many values, restore some to ensure we have enough data
    if (normalValues.length < numericValues.length * 0.7) {
      logger.warn(`Too many values filtered out as floods, restoring some to ensure adequate data`);
      // Re-calculate threshold to keep at least 85% of the data
      const adjustedThreshold = initialMin + (initialRange * 0.95);
      const adjustedValues = numericValues.filter(value => value <= adjustedThreshold);
      if (adjustedValues.length > normalValues.length) {
        normalValues.length = 0; // Clear array
        normalValues.push(...adjustedValues); // Use adjusted values instead
      }
    }
    
    // Calculate statistics on the filtered dataset (excluding major floods)
    const min = normalValues[0];
    const max = normalValues[normalValues.length - 1];
    const sum = normalValues.reduce((a, b) => a + b, 0);
    const mean = sum / normalValues.length;
    
    // Calculate median
    const mid = Math.floor(normalValues.length / 2);
    const median = normalValues.length % 2 === 0 
      ? (normalValues[mid - 1] + normalValues[mid]) / 2 
      : normalValues[mid];
    
    // Calculate low normal (roughly 20th percentile)
    // This gives a value that's above the absolute lowest but still represents low-normal conditions
    const lowIndex = Math.floor(normalValues.length * 0.2);
    const lowNormal = normalValues[lowIndex];
    
    return {
      min,
      max,
      mean,
      median,
      lowNormal,
      count: normalValues.length,
      originalCount: numericValues.length,
      floodsFiltered: numericValues.length - normalValues.length
    };
  } catch (error) {
    logger.error('Error calculating historical depth baseline:', error);
    return null;
  }
}

/**
 * Calculates baseline statistics for historical flow values
 * @param values Array of flow values with dates
 * @returns Object with calculated baseline statistics
 */
function calculateHistoricalFlowBaseline(values: Array<{value: number, date: string}>) {
  if (!values || values.length === 0) {
    return null;
  }
  
  try {
    // Extract just the numeric values
    const numericValues = values.map(v => v.value).filter(v => !isNaN(v));
    
    if (numericValues.length === 0) {
      return null;
    }
    
    // Sort values for calculations
    numericValues.sort((a, b) => a - b);
    
    // Calculate initial statistics to identify flood outliers
    const initialMax = numericValues[numericValues.length - 1];
    const initialMin = numericValues[0];
    const initialRange = initialMax - initialMin;

    // Filter out major flooding events (values in the top 15% of the range)
    // Flow values tend to have more extreme peaks during floods than depth values
    const floodThreshold = initialMin + (initialRange * 0.85); 
    const normalValues = numericValues.filter(value => value <= floodThreshold);
    
    logger.info(`Filtered out ${numericValues.length - normalValues.length} flood flow values above ${floodThreshold.toFixed(2)}`);
    
    // If we filtered out too many values, restore some to ensure we have enough data
    if (normalValues.length < numericValues.length * 0.7) {
      logger.warn(`Too many flow values filtered out as floods, restoring some to ensure adequate data`);
      // Re-calculate threshold to keep at least 85% of the data
      const adjustedThreshold = initialMin + (initialRange * 0.9);
      const adjustedValues = numericValues.filter(value => value <= adjustedThreshold);
      if (adjustedValues.length > normalValues.length) {
        normalValues.length = 0; // Clear array
        normalValues.push(...adjustedValues); // Use adjusted values instead
      }
    }
    
    // Calculate statistics on the filtered dataset (excluding major floods)
    const min = normalValues[0];
    const max = normalValues[normalValues.length - 1];
    const sum = normalValues.reduce((a, b) => a + b, 0);
    const mean = sum / normalValues.length;
    
    // Calculate median
    const mid = Math.floor(normalValues.length / 2);
    const median = normalValues.length % 2 === 0 
      ? (normalValues[mid - 1] + normalValues[mid]) / 2 
      : normalValues[mid];
    
    // Calculate low normal (roughly 20th percentile)
    const lowIndex = Math.floor(normalValues.length * 0.2);
    const lowNormal = normalValues[lowIndex];
    
    return {
      min,
      max,
      mean,
      median,
      lowNormal,
      count: normalValues.length,
      originalCount: numericValues.length,
      floodsFiltered: numericValues.length - normalValues.length
    };
  } catch (error) {
    logger.error('Error calculating historical flow baseline:', error);
    return null;
  }
}

/**
 * Calculates the most common value in an array of values
 * This represents the "normal" or baseline condition
 * @param values Array of string values
 * @returns The most common value, or undefined if no values
 */
function calculateMostCommonValue(values: string[]): string | undefined {
  if (!values || values.length === 0) {
    return undefined;
  }
  
  try {
    // Convert string values to numbers for calculation
    const numericValues = values
      .map(v => parseFloat(v))
      .filter(v => !isNaN(v));
    
    if (numericValues.length === 0) {
      return undefined;
    }
    
    // Group values into buckets with 2 decimal precision to account for small variations
    const buckets: Record<string, number> = {};
    
    numericValues.forEach(value => {
      // Round to 2 decimal places for bucketing
      const bucket = value.toFixed(2);
      buckets[bucket] = (buckets[bucket] || 0) + 1;
    });
    
    // Find the bucket with the most occurrences
    let mostCommonBucket = '';
    let maxCount = 0;
    
    for (const bucket in buckets) {
      if (buckets[bucket] > maxCount) {
        maxCount = buckets[bucket];
        mostCommonBucket = bucket;
      }
    }
    
    // Return the most common value
    return parseFloat(mostCommonBucket).toString();
  } catch (error) {
    logger.error('Error calculating most common value:', error);
    return undefined;
  }
}

/**
 * Refreshes creek metadata and then calculates new baselines
 * @param creekId Optional specific creek ID to refresh and calculate
 */
export async function refreshAndCalculateBaseline(creekId?: number) {
  try {
    if (creekId) {
      // Refresh and calculate for a specific creek
      logger.info(`Refreshing and calculating baseline for creek ID ${creekId}`);
      
      // First, refresh the creek's metadata
      const creek = await refreshCreekMetadata(creekId);
      
      // Cast the creek object to match our expected type
      const creekWithMetadata: CreekWithMetadata = {
        id: creek.id,
        usgsId: creek.usgsId,
        name: creek.name,
        metadata: creek.metadata as CreekWithMetadata['metadata']
      };
      
      // Then calculate the baseline
      return await calculateCreekBaseline(creekWithMetadata);
    } else {
      // Refresh and calculate for all creeks
      logger.info('Refreshing and calculating baselines for all creeks');
      
      // Get all creeks
      const allCreeks = await db.select().from(creeks);
      
      // Process each creek
      for (const creek of allCreeks) {
        try {
          // Refresh metadata
          const refreshedCreek = await refreshCreekMetadata(creek.id);
          
          // Cast the creek object to match our expected type
          const creekWithMetadata: CreekWithMetadata = {
            id: refreshedCreek.id,
            usgsId: refreshedCreek.usgsId,
            name: refreshedCreek.name,
            metadata: refreshedCreek.metadata as CreekWithMetadata['metadata']
          };
          
          // Calculate baseline
          await calculateCreekBaseline(creekWithMetadata);
        } catch (error) {
          logger.error(`Error processing creek ${creek.id} (${creek.name}):`, error);
          // Continue with the next creek
        }
      }
      
      logger.info('Completed refreshing and calculating baselines for all creeks');
    }
  } catch (error) {
    logger.error('Error in refresh and calculate baselines:', error);
    throw error;
  }
}