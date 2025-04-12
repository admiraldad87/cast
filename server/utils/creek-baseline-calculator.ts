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
 * Calculates baseline values for an individual creek
 * @param creek The creek to calculate baselines for
 */
async function calculateCreekBaseline(creek: CreekWithMetadata) {
  try {
    logger.debug(`Calculating baseline for creek ${creek.usgsId} (${creek.name})`);
    
    if (!creek.metadata) {
      logger.warn(`Creek ${creek.usgsId} (${creek.name}) has no metadata, skipping baseline calculation`);
      return;
    }
    
    // Extract depth and flow values from the metadata
    const depthValues = extractDepthValues(creek.metadata);
    const flowValues = extractFlowValues(creek.metadata);
    
    // Calculate the baseline values (most common value in the dataset)
    const baselineDepth = calculateMostCommonValue(depthValues);
    const baselineFlow = calculateMostCommonValue(flowValues);
    
    // Get the units for display
    const depthUnit = getDepthUnit(creek.metadata);
    const flowUnit = getFlowUnit(creek.metadata);
    
    // Update the creek record with the baseline values
    // Note: We're storing unit information in the metadata now since the schema doesn't have dedicated unit columns
    const [updatedCreek] = await db
      .update(creeks)
      .set({
        baselineDepth: baselineDepth !== undefined ? baselineDepth : null,
        baselineFlow: baselineFlow !== undefined ? baselineFlow : null,
        baselineLastUpdated: new Date(),
        // Store units in metadata if it exists
        metadata: creek.metadata ? {
          ...creek.metadata,
          baselineUnits: {
            depth: depthUnit,
            flow: flowUnit
          }
        } : null
      })
      .where(eq(creeks.id, creek.id))
      .returning();
    
    logger.info(
      `Baseline updated for creek ${creek.usgsId} (${creek.name}): ` +
      `depth=${baselineDepth || 'N/A'}${depthUnit}, flow=${baselineFlow || 'N/A'}${flowUnit}`
    );
    
    return updatedCreek;
  } catch (error) {
    logger.error(`Error calculating baseline for creek ${creek.usgsId}:`, error);
    throw error;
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