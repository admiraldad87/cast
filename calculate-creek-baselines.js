/**
 * Comprehensive Creek Baseline Calculator
 * 
 * This script calculates accurate baseline depth and flow values for all creeks
 * by analyzing historical USGS data to establish normal water conditions.
 * 
 * The baseline represents the median conditions over the past 2 years,
 * which provides a stable reference point for current condition analysis.
 */

import { db } from './server/db.js';
import { creeks } from './shared/schema.js';
import { eq } from 'drizzle-orm';

/**
 * Configuration
 */
const CONFIG = {
  // How far back to look for historical data (in days)
  LOOKBACK_DAYS: 730, // 2 years
  
  // Minimum number of data points required for a reliable baseline
  MIN_DATA_POINTS: 50,
  
  // Statistical method to use for baseline calculation
  BASELINE_METHOD: 'median', // 'median', 'mean', or 'mode'
  
  // Maximum number of creeks to process in a single batch
  BATCH_SIZE: 10,
  
  // Delay between API calls to respect USGS rate limits
  API_DELAY_MS: 500
};

/**
 * Logging utility
 */
function log(message) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${message}`);
}

/**
 * Sleep utility for rate limiting
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Fetch historical data from USGS for a specific creek
 */
async function fetchHistoricalData(usgsId, parameterCode, startDate, endDate) {
  const baseUrl = 'https://waterservices.usgs.gov/nwis/dv/';
  const params = new URLSearchParams({
    format: 'json',
    sites: usgsId,
    parameterCd: parameterCode,
    startDT: startDate,
    endDT: endDate,
    siteStatus: 'all'
  });
  
  try {
    log(`Fetching historical data for ${usgsId}, parameter ${parameterCode}`);
    const response = await fetch(`${baseUrl}?${params}`);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    // Extract time series data
    const timeSeries = data?.value?.timeSeries?.[0];
    if (!timeSeries) {
      log(`No time series data found for ${usgsId}, parameter ${parameterCode}`);
      return [];
    }
    
    const values = timeSeries.values?.[0]?.value || [];
    log(`Retrieved ${values.length} data points for ${usgsId}, parameter ${parameterCode}`);
    
    return values;
  } catch (error) {
    log(`Error fetching data for ${usgsId}, parameter ${parameterCode}: ${error.message}`);
    return [];
  }
}

/**
 * Calculate statistical baseline from data array
 */
function calculateBaseline(values, method = 'median') {
  if (!values || values.length === 0) {
    return null;
  }
  
  // Convert to numbers and filter out invalid values
  const numericValues = values
    .map(v => parseFloat(v.value))
    .filter(v => !isNaN(v) && v > 0); // Remove negative and invalid values
  
  if (numericValues.length < CONFIG.MIN_DATA_POINTS) {
    log(`Insufficient data points: ${numericValues.length} (minimum: ${CONFIG.MIN_DATA_POINTS})`);
    return null;
  }
  
  switch (method) {
    case 'median':
      numericValues.sort((a, b) => a - b);
      const mid = Math.floor(numericValues.length / 2);
      return numericValues.length % 2 === 0
        ? (numericValues[mid - 1] + numericValues[mid]) / 2
        : numericValues[mid];
    
    case 'mean':
      return numericValues.reduce((sum, val) => sum + val, 0) / numericValues.length;
    
    case 'mode':
      // For mode, we'll use a simplified approach with binning
      const bins = {};
      const binSize = Math.max(0.1, Math.max(...numericValues) / 50); // 50 bins
      
      numericValues.forEach(val => {
        const bin = Math.round(val / binSize) * binSize;
        bins[bin] = (bins[bin] || 0) + 1;
      });
      
      let maxCount = 0;
      let mode = 0;
      for (const [bin, count] of Object.entries(bins)) {
        if (count > maxCount) {
          maxCount = count;
          mode = parseFloat(bin);
        }
      }
      return mode;
    
    default:
      throw new Error(`Unknown baseline method: ${method}`);
  }
}

/**
 * Calculate baselines for a single creek
 */
async function calculateCreekBaselines(creek) {
  log(`\n=== Processing ${creek.name} (${creek.usgsId}) ===`);
  
  const endDate = new Date().toISOString().split('T')[0];
  const startDate = new Date(Date.now() - CONFIG.LOOKBACK_DAYS * 24 * 60 * 60 * 1000)
    .toISOString().split('T')[0];
  
  log(`Date range: ${startDate} to ${endDate}`);
  
  // Fetch depth data (parameter 00065)
  const depthData = await fetchHistoricalData(creek.usgsId, '00065', startDate, endDate);
  await sleep(CONFIG.API_DELAY_MS);
  
  // Fetch flow data (parameter 00060)
  const flowData = await fetchHistoricalData(creek.usgsId, '00060', startDate, endDate);
  await sleep(CONFIG.API_DELAY_MS);
  
  // Calculate baselines
  const baselineDepth = calculateBaseline(depthData, CONFIG.BASELINE_METHOD);
  const baselineFlow = calculateBaseline(flowData, CONFIG.BASELINE_METHOD);
  
  log(`Calculated baselines:`);
  log(`  Depth: ${baselineDepth ? baselineDepth.toFixed(3) + ' ft' : 'N/A'} (from ${depthData.length} points)`);
  log(`  Flow: ${baselineFlow ? baselineFlow.toFixed(1) + ' cfs' : 'N/A'} (from ${flowData.length} points)`);
  
  return {
    creekId: creek.id,
    baselineDepth,
    baselineFlow,
    depthDataPoints: depthData.length,
    flowDataPoints: flowData.length,
    calculatedAt: new Date()
  };
}

/**
 * Update creek baseline in database
 */
async function updateCreekBaseline(creekId, baselineDepth, baselineFlow) {
  try {
    const updateData = {
      baselineLastUpdated: new Date()
    };
    
    if (baselineDepth !== null) {
      updateData.baselineDepth = baselineDepth;
    }
    
    if (baselineFlow !== null) {
      updateData.baselineFlow = baselineFlow;
    }
    
    await db
      .update(creeks)
      .set(updateData)
      .where(eq(creeks.id, creekId));
    
    log(`✅ Updated baseline for creek ${creekId}`);
  } catch (error) {
    log(`❌ Failed to update baseline for creek ${creekId}: ${error.message}`);
  }
}

/**
 * Process all creeks and calculate their baselines
 */
async function calculateAllCreekBaselines() {
  log('🚀 Starting comprehensive creek baseline calculation...');
  log(`Configuration:`);
  log(`  Lookback period: ${CONFIG.LOOKBACK_DAYS} days`);
  log(`  Minimum data points: ${CONFIG.MIN_DATA_POINTS}`);
  log(`  Baseline method: ${CONFIG.BASELINE_METHOD}`);
  log(`  Batch size: ${CONFIG.BATCH_SIZE}`);
  log(`  API delay: ${CONFIG.API_DELAY_MS}ms`);
  
  try {
    // Get all active creeks
    const allCreeks = await db
      .select()
      .from(creeks)
      .where(eq(creeks.active, true));
    
    log(`\n📊 Found ${allCreeks.length} active creeks to process`);
    
    const results = {
      processed: 0,
      successful: 0,
      failed: 0,
      depthUpdated: 0,
      flowUpdated: 0,
      errors: []
    };
    
    // Process creeks in batches
    for (let i = 0; i < allCreeks.length; i += CONFIG.BATCH_SIZE) {
      const batch = allCreeks.slice(i, i + CONFIG.BATCH_SIZE);
      
      log(`\n📦 Processing batch ${Math.floor(i / CONFIG.BATCH_SIZE) + 1}/${Math.ceil(allCreeks.length / CONFIG.BATCH_SIZE)}`);
      log(`Creeks ${i + 1}-${Math.min(i + CONFIG.BATCH_SIZE, allCreeks.length)} of ${allCreeks.length}`);
      
      for (const creek of batch) {
        try {
          results.processed++;
          
          const baselines = await calculateCreekBaselines(creek);
          
          if (baselines.baselineDepth !== null || baselines.baselineFlow !== null) {
            await updateCreekBaseline(
              baselines.creekId,
              baselines.baselineDepth,
              baselines.baselineFlow
            );
            
            results.successful++;
            if (baselines.baselineDepth !== null) results.depthUpdated++;
            if (baselines.baselineFlow !== null) results.flowUpdated++;
          } else {
            log(`⚠️  No valid baselines calculated for ${creek.name}`);
            results.failed++;
          }
          
        } catch (error) {
          log(`❌ Error processing ${creek.name}: ${error.message}`);
          results.failed++;
          results.errors.push(`${creek.name} (${creek.usgsId}): ${error.message}`);
        }
      }
      
      // Pause between batches
      if (i + CONFIG.BATCH_SIZE < allCreeks.length) {
        log(`⏳ Pausing 2 seconds between batches...`);
        await sleep(2000);
      }
    }
    
    // Final report
    log(`\n🎉 Creek baseline calculation completed!`);
    log(`📈 Results Summary:`);
    log(`  Total processed: ${results.processed}`);
    log(`  Successful: ${results.successful}`);
    log(`  Failed: ${results.failed}`);
    log(`  Depth baselines updated: ${results.depthUpdated}`);
    log(`  Flow baselines updated: ${results.flowUpdated}`);
    
    if (results.errors.length > 0) {
      log(`\n❌ Errors encountered:`);
      results.errors.forEach(error => log(`  - ${error}`));
    }
    
    log(`\n✅ Baseline calculation process complete!`);
    
  } catch (error) {
    log(`💥 Fatal error in baseline calculation: ${error.message}`);
    throw error;
  }
}

/**
 * Main execution
 */
async function main() {
  try {
    await calculateAllCreekBaselines();
    process.exit(0);
  } catch (error) {
    log(`💥 Script failed: ${error.message}`);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { calculateAllCreekBaselines, calculateCreekBaselines };