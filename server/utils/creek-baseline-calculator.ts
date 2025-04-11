import { db } from '../../db';
import { creeks } from '../../db/schema';
import { eq } from 'drizzle-orm';
import { getCreekMetadata } from './creek-metadata-processor';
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
    logger.info('Starting baseline calculation for creeks');
    
    // Get all active creeks with metadata
    const allCreeks = await db.query.creeks.findMany({
      where: eq(creeks.active, true),
      columns: {
        id: true,
        usgsId: true,
        metadata: true
      }
    });
    
    logger.info(`Found ${allCreeks.length} active creeks to process`);
    
    // Process each creek to calculate baseline values
    for (const creek of allCreeks) {
      try {
        await calculateCreekBaseline(creek);
      } catch (error) {
        logger.error(`Error calculating baseline for creek ${creek.usgsId}:`, error);
      }
    }
    
    logger.info('Completed baseline calculation for all creeks');
  } catch (error) {
    logger.error('Error in baseline calculation process:', error);
  }
}

/**
 * Calculates baseline values for an individual creek
 * @param creek The creek to calculate baselines for
 */
async function calculateCreekBaseline(creek: CreekWithMetadata) {
  // Skip if no metadata or time series data
  if (!creek.metadata?.value?.timeSeries || creek.metadata.value.timeSeries.length === 0) {
    logger.info(`Creek ${creek.usgsId} has no time series data, skipping baseline calculation`);
    return;
  }
  
  // Extract depth and flow values from time series
  let depthValues: string[] = [];
  let flowValues: string[] = [];
  
  for (const series of creek.metadata.value.timeSeries) {
    const variableName = series.variable?.variableName?.toLowerCase() || '';
    
    // Skip if no values in time series
    if (!series.values || !series.values[0] || !series.values[0].value) {
      continue;
    }
    
    // Extract all values for this variable
    const values = series.values[0].value.map(v => v.value).filter(Boolean) as string[];
    
    // Categorize values by variable type
    if (variableName.includes('gauge height') || variableName.includes('depth') || variableName.includes('stage')) {
      depthValues = values;
    } else if (variableName.includes('flow') || variableName.includes('discharge')) {
      flowValues = values;
    }
  }
  
  // Calculate the most common value for each metric (baseline)
  const baselineDepth = calculateMostCommonValue(depthValues);
  const baselineFlow = calculateMostCommonValue(flowValues);
  
  // Update the creek with baseline values
  if (baselineDepth || baselineFlow) {
    try {
      await db.update(creeks)
        .set({
          baselineDepth,
          baselineFlow,
          baselineLastUpdated: new Date()
        })
        .where(eq(creeks.id, creek.id));
      
      logger.info(`Updated baseline values for creek ${creek.usgsId}: depth=${baselineDepth}, flow=${baselineFlow}`);
    } catch (error) {
      logger.error(`Error updating baseline values for creek ${creek.usgsId}:`, error);
    }
  } else {
    logger.info(`No baseline values calculated for creek ${creek.usgsId}`);
  }
}

/**
 * Calculates the most common value in an array of values
 * This represents the "normal" or baseline condition
 * @param values Array of string values
 * @returns The most common value, or undefined if no values
 */
function calculateMostCommonValue(values: string[]): string | undefined {
  if (!values.length) {
    return undefined;
  }
  
  // Round values to the nearest 0.1 to account for minor fluctuations
  const roundedValues = values.map(v => {
    const num = parseFloat(v);
    return isNaN(num) ? v : num.toFixed(1);
  });
  
  // Count occurrences of each value
  const valueCounts = roundedValues.reduce((acc, val) => {
    acc[val] = (acc[val] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  // Find the most common value
  let mostCommonValue: string | undefined;
  let highestCount = 0;
  
  for (const [value, count] of Object.entries(valueCounts)) {
    if (count > highestCount) {
      highestCount = count;
      mostCommonValue = value;
    }
  }
  
  return mostCommonValue;
}

/**
 * Refreshes creek metadata and then calculates new baselines
 * @param creekId Optional specific creek ID to refresh and calculate
 */
export async function refreshAndCalculateBaseline(creekId?: number) {
  try {
    if (creekId) {
      // Refresh single creek
      const creek = await db.query.creeks.findFirst({
        where: eq(creeks.id, creekId),
        columns: {
          id: true,
          usgsId: true,
        }
      });
      
      if (!creek) {
        logger.error(`Creek with ID ${creekId} not found`);
        return;
      }
      
      // Fetch fresh metadata
      const metadata = await getCreekMetadata(creek.usgsId);
      
      // Update creek with new metadata
      await db.update(creeks)
        .set({
          metadata,
          lastUpdated: new Date()
        })
        .where(eq(creeks.id, creek.id));
        
      // Calculate baseline with fresh data
      await calculateCreekBaseline({
        ...creek,
        metadata
      });
      
    } else {
      // Refresh all creeks (this could be resource intensive)
      logger.info('Starting full refresh and baseline recalculation');
      
      const allCreeks = await db.query.creeks.findMany({
        where: eq(creeks.active, true),
        columns: {
          id: true,
          usgsId: true,
        }
      });
      
      for (const creek of allCreeks) {
        try {
          // Fetch fresh metadata
          const metadata = await getCreekMetadata(creek.usgsId);
          
          // Update creek with new metadata
          await db.update(creeks)
            .set({
              metadata,
              lastUpdated: new Date()
            })
            .where(eq(creeks.id, creek.id));
            
          // Calculate baseline with fresh data
          await calculateCreekBaseline({
            ...creek,
            metadata
          });
          
          // Pause briefly to avoid overwhelming external APIs
          await new Promise(resolve => setTimeout(resolve, 500));
          
        } catch (error) {
          logger.error(`Error refreshing creek ${creek.usgsId}:`, error);
        }
      }
      
      logger.info('Completed full refresh and baseline recalculation');
    }
  } catch (error) {
    logger.error('Error in refresh and baseline calculation process:', error);
  }
}