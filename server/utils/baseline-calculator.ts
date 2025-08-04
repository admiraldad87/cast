/**
 * Creek Baseline Calculator
 * 
 * Fixes the root cause of missing baseline data by providing a robust
 * calculation system that can run within the server context.
 */

import { eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import * as schema from '../../shared/schema.js';

const { creeks } = schema;

interface HistoricalDataPoint {
  value: string;
  dateTime: string;
  qualifiers?: string[];
}

interface USGSResponse {
  value?: {
    timeSeries?: Array<{
      values?: Array<{
        value?: HistoricalDataPoint[];
      }>;
    }>;
  };
}

/**
 * Configuration for baseline calculation
 */
const CONFIG = {
  LOOKBACK_DAYS: 365,
  MIN_DATA_POINTS: 30,
  API_DELAY_MS: 1500,
  MAX_RETRIES: 3
};

/**
 * Sleep utility for API rate limiting
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Fetch historical USGS data with retry logic
 */
async function fetchHistoricalData(
  usgsId: string, 
  parameterCode: string, 
  days: number = CONFIG.LOOKBACK_DAYS
): Promise<HistoricalDataPoint[]> {
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - (days * 24 * 60 * 60 * 1000));
  
  const baseUrl = 'https://waterservices.usgs.gov/nwis/dv/';
  const params = new URLSearchParams({
    format: 'json',
    sites: usgsId,
    parameterCd: parameterCode,
    startDT: startDate.toISOString().split('T')[0],
    endDT: endDate.toISOString().split('T')[0],
    siteStatus: 'all'
  });

  for (let attempt = 0; attempt < CONFIG.MAX_RETRIES; attempt++) {
    try {
      console.log(`🔄 Fetching ${parameterCode} data for ${usgsId} (attempt ${attempt + 1})`);
      
      const response = await fetch(`${baseUrl}?${params}`, {
        headers: {
          'User-Agent': 'OurCasts-Baseline-Calculator/1.0 (contact@ourcasts.app)'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data: USGSResponse = await response.json();
      const timeSeries = data?.value?.timeSeries?.[0];
      const values = timeSeries?.values?.[0]?.value || [];
      
      // Filter out invalid data points
      const validValues = values.filter(point => {
        const value = parseFloat(point.value);
        return !isNaN(value) && value >= 0 && value < 999999;
      });

          console.log(`✅ Retrieved ${validValues.length} valid data points for ${usgsId} (${parameterCode})`);
      
      // Store original data structure to maintain compatibility
      return validValues.map(point => ({
        ...point,
        value: point.value.toString() // Ensure value is string for consistency
      }));

    } catch (error) {
      console.log(`❌ Attempt ${attempt + 1} failed for ${usgsId} (${parameterCode}): ${error}`);
      
      if (attempt < CONFIG.MAX_RETRIES - 1) {
        await sleep(CONFIG.API_DELAY_MS * (attempt + 1)); // Exponential backoff
      }
    }
  }

  console.log(`💀 All attempts failed for ${usgsId} (${parameterCode})`);
  return [];
}

/**
 * Calculate median baseline from historical data
 */
function calculateMedianBaseline(dataPoints: HistoricalDataPoint[]): number | null {
  if (dataPoints.length < CONFIG.MIN_DATA_POINTS) {
    console.log(`⚠️ Insufficient data: ${dataPoints.length} points (need ${CONFIG.MIN_DATA_POINTS})`);
    return null;
  }

  const values = dataPoints
    .map(point => parseFloat(point.value))
    .filter(value => !isNaN(value) && value >= 0)
    .sort((a, b) => a - b);

  if (values.length === 0) return null;

  const mid = Math.floor(values.length / 2);
  const median = values.length % 2 === 0 
    ? (values[mid - 1] + values[mid]) / 2 
    : values[mid];

  console.log(`📊 Calculated median: ${median.toFixed(3)} from ${values.length} data points`);
  return median;
}

/**
 * Calculate baselines for a single creek
 */
export async function calculateCreekBaselines(creekId: number, usgsId: string): Promise<{
  success: boolean;
  depthBaseline?: number;
  flowBaseline?: number;
  error?: string;
}> {
  console.log(`\n🎯 Processing creek ${creekId} (${usgsId})`);

  try {
    // Fetch depth data (parameter 00065)
    const depthData = await fetchHistoricalData(usgsId, '00065');
    await sleep(CONFIG.API_DELAY_MS);

    // Fetch flow data (parameter 00060)  
    const flowData = await fetchHistoricalData(usgsId, '00060');
    await sleep(CONFIG.API_DELAY_MS);

    // Calculate baselines
    const depthBaseline = calculateMedianBaseline(depthData);
    const flowBaseline = calculateMedianBaseline(flowData);

    // Update database only if we have NEW valid baselines (don't overwrite existing good data)
    const existingCreek = await db.select().from(creeks).where(eq(creeks.id, creekId)).limit(1);
    
    if (existingCreek.length === 0) {
      console.log(`❌ Creek ${creekId} not found in database`);
      return { success: false, error: 'Creek not found' };
    }

    const updates: any = {
      baselineLastUpdated: new Date()
    };

    let hasUpdates = false;

    // Only update depth baseline if it's missing OR the new calculation is significantly better
    if (depthBaseline !== null) {
      const currentDepth = existingCreek[0].baselineDepth;
      if (!currentDepth || Math.abs(parseFloat(currentDepth) - depthBaseline) > depthBaseline * 0.5) {
        updates.baselineDepth = depthBaseline.toString();
        hasUpdates = true;
        console.log(`📊 Updating depth baseline: ${currentDepth || 'null'} → ${depthBaseline.toFixed(3)}`);
      } else {
        console.log(`✓ Keeping existing depth baseline: ${currentDepth} (new: ${depthBaseline.toFixed(3)})`);
      }
    }

    // Only update flow baseline if it's missing OR the new calculation is significantly better
    if (flowBaseline !== null) {
      const currentFlow = existingCreek[0].baselineFlow;
      if (!currentFlow || Math.abs(parseFloat(currentFlow) - flowBaseline) > flowBaseline * 0.5) {
        updates.baselineFlow = flowBaseline.toString();
        hasUpdates = true;
        console.log(`📊 Updating flow baseline: ${currentFlow || 'null'} → ${flowBaseline.toFixed(1)}`);
      } else {
        console.log(`✓ Keeping existing flow baseline: ${currentFlow} (new: ${flowBaseline.toFixed(1)})`);
      }
    }

    if (hasUpdates) {
      await db.update(creeks)
        .set(updates)
        .where(eq(creeks.id, creekId));

      console.log(`✅ Updated baselines for creek ${creekId} (${usgsId})`);
    } else {
      console.log(`✓ No baseline updates needed for creek ${creekId} - existing data is adequate`);
    }

    return {
      success: true,
      depthBaseline: depthBaseline || undefined,
      flowBaseline: flowBaseline || undefined
    };

  } catch (error) {
    console.log(`💥 Error processing creek ${creekId}: ${error}`);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

/**
 * Calculate baselines for creeks missing data
 */
export async function fixMissingBaselines(batchSize: number = 5): Promise<{
  processed: number;
  successful: number;
  failed: number;
  details: Array<{ creekId: number; usgsId: string; success: boolean; error?: string }>;
}> {
  console.log('🚀 Starting baseline repair process...');

  // Find creeks with missing baselines
  const creeksWithMissingData = await db
    .select({
      id: creeks.id,
      usgsId: creeks.usgsId,
      name: creeks.name,
      baselineDepth: creeks.baselineDepth,
      baselineFlow: creeks.baselineFlow
    })
    .from(creeks)
    .where(eq(creeks.active, true));

  const needsRepair = creeksWithMissingData.filter(creek => 
    creek.baselineDepth === null || creek.baselineFlow === null
  );

  // Prioritize creeks with missing data first, then those with very old baselines
  const prioritized = needsRepair.sort((a, b) => {
    const aMissingBoth = (!a.baselineDepth && !a.baselineFlow) ? 1 : 0;
    const bMissingBoth = (!b.baselineDepth && !b.baselineFlow) ? 1 : 0;
    return bMissingBoth - aMissingBoth; // Missing both data types get highest priority
  });

  console.log(`📋 Found ${needsRepair.length} creeks needing baseline repair`);

  const results = {
    processed: 0,
    successful: 0,
    failed: 0,
    details: [] as Array<{ creekId: number; usgsId: string; success: boolean; error?: string }>
  };

  // Process in batches
  for (let i = 0; i < prioritized.length; i += batchSize) {
    const batch = prioritized.slice(i, i + batchSize);
    console.log(`\n📦 Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(prioritized.length / batchSize)}`);

    for (const creek of batch) {
      const result = await calculateCreekBaselines(creek.id, creek.usgsId);
      results.processed++;

      if (result.success) {
        results.successful++;
      } else {
        results.failed++;
      }

      results.details.push({
        creekId: creek.id,
        usgsId: creek.usgsId,
        success: result.success,
        error: result.error
      });
    }

    // Wait between batches to respect rate limits
    if (i + batchSize < needsRepair.length) {
      console.log(`⏳ Waiting ${CONFIG.API_DELAY_MS}ms before next batch...`);
      await sleep(CONFIG.API_DELAY_MS);
    }
  }

  console.log(`\n🎉 Baseline repair completed!`);
  console.log(`📊 Results: ${results.successful}/${results.processed} successful, ${results.failed} failed`);

  return results;
}