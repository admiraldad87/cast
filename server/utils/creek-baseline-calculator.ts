import { db } from '@db';
import { creeks } from '@db/schema';
import { eq } from 'drizzle-orm';
import { getCreekMetadata, extractDepthValue, extractFlowValue } from './creek-metadata-processor';
import { logger } from './logger';

interface TimeSeriesData {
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

interface CreekWithMetadata {
  id: number;
  usgsId: string;
  metadata: {
    value?: {
      timeSeries?: TimeSeriesData[];
    };
  } | null;
}

/**
 * Calculates baseline values for creek depth and flow by analyzing historical data
 * This function should be run on a daily basis to keep baselines updated
 */
export async function calculateBaselines() {
  try {
    logger.info('Starting baseline calculation for all creeks');
    
    // Get all creeks from the database
    const allCreeks = await db
      .select()
      .from(creeks);
    
    logger.info(`Found ${allCreeks.length} creeks to process`);
    
    // Process each creek in sequence to avoid overwhelming the USGS API
    for (const creek of allCreeks) {
      await calculateCreekBaseline({
        id: creek.id,
        usgsId: creek.usgsId,
        metadata: null
      });
      
      // Add a small delay between API calls to be nice to the USGS server
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    logger.info('Baseline calculation complete for all creeks');
  } catch (error) {
    logger.error('Error during baseline calculation:', error);
    throw error;
  }
}

/**
 * Calculates baseline values for an individual creek
 * @param creek The creek to calculate baselines for
 */
async function calculateCreekBaseline(creek: CreekWithMetadata) {
  try {
    logger.info(`Calculating baseline for creek ID ${creek.id} (USGS ID: ${creek.usgsId})`);
    
    // Skip if no USGS ID is available
    if (!creek.usgsId) {
      logger.warn(`Creek ID ${creek.id} has no USGS ID, skipping baseline calculation`);
      return;
    }
    
    // Fetch fresh metadata if not provided
    if (!creek.metadata) {
      logger.info(`Fetching fresh metadata for creek ID ${creek.id}`);
      creek.metadata = await getCreekMetadata(creek.usgsId);
      
      if (!creek.metadata) {
        logger.warn(`Failed to fetch metadata for creek ID ${creek.id}, skipping baseline calculation`);
        return;
      }
    }
    
    // Extract historical depth and flow values from the metadata
    const depthValues: string[] = [];
    const flowValues: string[] = [];
    
    if (creek.metadata?.value?.timeSeries) {
      creek.metadata.value.timeSeries.forEach(series => {
        // Look for depth/gauge height series
        if (series.variable?.variableName?.toLowerCase().includes('gauge height') ||
            series.variable?.variableName?.toLowerCase().includes('depth') ||
            series.variable?.variableName?.toLowerCase().includes('stage')) {
          
          series.values?.forEach(valueSet => {
            valueSet.value?.forEach(item => {
              if (item.value) {
                depthValues.push(item.value);
              }
            });
          });
        }
        
        // Look for flow/discharge series
        if (series.variable?.variableName?.toLowerCase().includes('flow') ||
            series.variable?.variableName?.toLowerCase().includes('discharge')) {
          
          series.values?.forEach(valueSet => {
            valueSet.value?.forEach(item => {
              if (item.value) {
                flowValues.push(item.value);
              }
            });
          });
        }
      });
    }
    
    // Calculate baseline values based on historical data
    let baselineDepth: string | null = null;
    let baselineFlow: string | null = null;
    
    if (depthValues.length > 0) {
      const calculatedDepth = calculateMostCommonValue(depthValues);
      baselineDepth = calculatedDepth || null;
      logger.info(`Calculated baseline depth for creek ID ${creek.id}: ${baselineDepth}`);
    }
    
    if (flowValues.length > 0) {
      const calculatedFlow = calculateMostCommonValue(flowValues);
      baselineFlow = calculatedFlow || null;
      logger.info(`Calculated baseline flow for creek ID ${creek.id}: ${baselineFlow}`);
    }
    
    // Update the creek in the database with the new baseline values
    await db
      .update(creeks)
      .set({
        baselineDepth,
        baselineFlow,
        baselineLastUpdated: new Date()
      })
      .where(eq(creeks.id, creek.id));
    
    logger.info(`Updated baseline values for creek ID ${creek.id}`);
  } catch (error) {
    logger.error(`Error calculating baseline for creek ID ${creek.id}:`, error);
  }
}

/**
 * Calculates the most common value in an array of values
 * This represents the "normal" or baseline condition
 * @param values Array of string values
 * @returns The most common value, or undefined if no values
 */
function calculateMostCommonValue(values: string[]): string | undefined {
  if (!values.length) return undefined;
  
  // Create a map to track frequency of each value
  const frequencyMap = new Map<string, number>();
  
  // Count occurrences of each value
  values.forEach(value => {
    const count = frequencyMap.get(value) || 0;
    frequencyMap.set(value, count + 1);
  });
  
  // Find the most common value
  let mostCommonValue: string | undefined = undefined;
  let highestFrequency = 0;
  
  frequencyMap.forEach((frequency, value) => {
    if (frequency > highestFrequency) {
      highestFrequency = frequency;
      mostCommonValue = value;
    }
  });
  
  return mostCommonValue;
}

/**
 * Refreshes creek metadata and then calculates new baselines
 * @param creekId Optional specific creek ID to refresh and calculate
 */
export async function refreshAndCalculateBaseline(creekId?: number) {
  try {
    if (creekId) {
      // Process a single creek
      const [creek] = await db
        .select()
        .from(creeks)
        .where(eq(creeks.id, creekId));
      
      if (!creek) {
        logger.error(`Creek with ID ${creekId} not found`);
        return;
      }
      
      // Fetch fresh metadata and calculate baselines
      const metadata = await getCreekMetadata(creek.usgsId);
      
      await calculateCreekBaseline({
        id: creek.id,
        usgsId: creek.usgsId,
        metadata
      });
      
      logger.info(`Completed baseline refresh for creek ID ${creekId}`);
    } else {
      // Process all creeks
      await calculateBaselines();
    }
  } catch (error) {
    logger.error('Error refreshing and calculating baselines:', error);
    throw error;
  }
}