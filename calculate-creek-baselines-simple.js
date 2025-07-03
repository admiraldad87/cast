/**
 * Simple Creek Baseline Calculator
 * 
 * This script calculates baseline depth and flow values for creeks by analyzing
 * historical USGS data. It runs using the same database connection as the server.
 */

import 'dotenv/config';
import { neonConfig, Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { creeks } from './shared/schema.ts';
import { eq } from 'drizzle-orm';

// Database setup (same as server)
neonConfig.fetchConnectionCache = true;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

/**
 * Configuration
 */
const CONFIG = {
  LOOKBACK_DAYS: 365, // 1 year for faster processing
  MIN_DATA_POINTS: 30,
  BASELINE_METHOD: 'median',
  BATCH_SIZE: 5, // Smaller batches
  API_DELAY_MS: 1000 // Longer delay to respect rate limits
};

/**
 * Logging utility
 */
function log(message) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${message}`);
}

/**
 * Sleep utility
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Fetch historical data from USGS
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
    log(`Fetching data for ${usgsId}, parameter ${parameterCode}`);
    const response = await fetch(`${baseUrl}?${params}`, {
      headers: {
        'User-Agent': 'OurCasts/1.0 (creek baseline calculator)'
      }
    });
    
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
    log(`Retrieved ${values.length} data points for ${usgsId}`);
    
    return values;
  } catch (error) {
    log(`Error fetching data for ${usgsId}: ${error.message}`);
    return [];
  }
}

/**
 * Calculate median baseline from data array
 */
function calculateMedianBaseline(values) {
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
  
  // Calculate median
  numericValues.sort((a, b) => a - b);
  const mid = Math.floor(numericValues.length / 2);
  const median = numericValues.length % 2 === 0
    ? (numericValues[mid - 1] + numericValues[mid]) / 2
    : numericValues[mid];
  
  return median;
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
  const baselineDepth = calculateMedianBaseline(depthData);
  const baselineFlow = calculateMedianBaseline(flowData);
  
  log(`Calculated baselines:`);
  log(`  Depth: ${baselineDepth ? baselineDepth.toFixed(3) + ' ft' : 'N/A'} (from ${depthData.length} points)`);
  log(`  Flow: ${baselineFlow ? baselineFlow.toFixed(1) + ' cfs' : 'N/A'} (from ${flowData.length} points)`);
  
  return {
    creekId: creek.id,
    baselineDepth,
    baselineFlow,
    depthDataPoints: depthData.length,
    flowDataPoints: flowData.length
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
    return true;
  } catch (error) {
    log(`❌ Failed to update baseline for creek ${creekId}: ${error.message}`);
    return false;
  }
}

/**
 * Process a smaller batch of creeks for initial testing
 */
async function calculateSampleCreekBaselines() {
  log('🚀 Starting sample creek baseline calculation...');
  log(`Configuration: ${CONFIG.LOOKBACK_DAYS} days, minimum ${CONFIG.MIN_DATA_POINTS} points`);
  
  try {
    // Get a sample of active creeks (limit to 10 for testing)
    const sampleCreeks = await db
      .select()
      .from(creeks)
      .where(eq(creeks.active, true))
      .limit(10);
    
    log(`\n📊 Processing ${sampleCreeks.length} sample creeks`);
    
    const results = {
      processed: 0,
      successful: 0,
      failed: 0,
      depthUpdated: 0,
      flowUpdated: 0
    };
    
    for (const creek of sampleCreeks) {
      try {
        results.processed++;
        
        const baselines = await calculateCreekBaselines(creek);
        
        if (baselines.baselineDepth !== null || baselines.baselineFlow !== null) {
          const success = await updateCreekBaseline(
            baselines.creekId,
            baselines.baselineDepth,
            baselines.baselineFlow
          );
          
          if (success) {
            results.successful++;
            if (baselines.baselineDepth !== null) results.depthUpdated++;
            if (baselines.baselineFlow !== null) results.flowUpdated++;
          } else {
            results.failed++;
          }
        } else {
          log(`⚠️  No valid baselines calculated for ${creek.name}`);
          results.failed++;
        }
        
      } catch (error) {
        log(`❌ Error processing ${creek.name}: ${error.message}`);
        results.failed++;
      }
    }
    
    // Final report
    log(`\n🎉 Sample baseline calculation completed!`);
    log(`📈 Results Summary:`);
    log(`  Total processed: ${results.processed}`);
    log(`  Successful: ${results.successful}`);
    log(`  Failed: ${results.failed}`);
    log(`  Depth baselines updated: ${results.depthUpdated}`);
    log(`  Flow baselines updated: ${results.flowUpdated}`);
    
    log(`\n✅ Sample calculation complete!`);
    
  } catch (error) {
    log(`💥 Fatal error: ${error.message}`);
    throw error;
  }
}

/**
 * Main execution
 */
async function main() {
  try {
    await calculateSampleCreekBaselines();
    await pool.end();
    process.exit(0);
  } catch (error) {
    log(`💥 Script failed: ${error.message}`);
    await pool.end();
    process.exit(1);
  }
}

// Run the script
main();