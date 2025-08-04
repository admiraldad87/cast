/**
 * Accurate Creek Baseline Calculator
 * 
 * This script calculates proper baseline depth and flow values for all creeks
 * by fetching real historical USGS data and computing median values over 1 year.
 * 
 * Fixes the issue where baselines were set too low using generic categorization.
 */

import 'dotenv/config';
import { neonConfig, Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { eq } from 'drizzle-orm';

// Database setup
neonConfig.fetchConnectionCache = true;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

// Manual schema definition to avoid import issues
const creeks = {
  id: 'id',
  usgsId: 'usgs_id', 
  name: 'name',
  active: 'active',
  baselineDepth: 'baseline_depth',
  baselineFlow: 'baseline_flow',
  baselineLastUpdated: 'baseline_last_updated'
};

/**
 * Configuration
 */
const CONFIG = {
  LOOKBACK_DAYS: 365, // 1 year of data
  MIN_DATA_POINTS: 30, // Minimum points for reliable baseline
  API_DELAY_MS: 1500, // Longer delay to respect USGS rate limits
  BATCH_SIZE: 5, // Small batches to avoid overwhelming USGS
  MAX_RETRIES: 3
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
 * Fetch historical data from USGS with retry logic
 */
async function fetchHistoricalDataWithRetry(usgsId, parameterCode, startDate, endDate, retries = 0) {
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
    log(`Fetching ${parameterCode} data for ${usgsId} (attempt ${retries + 1})`);
    
    const response = await fetch(`${baseUrl}?${params}`, {
      headers: {
        'User-Agent': 'OurCasts/1.0 Baseline Calculator'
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
    log(`Retrieved ${values.length} data points for ${usgsId}, parameter ${parameterCode}`);
    
    return values;
    
  } catch (error) {
    log(`Error fetching data for ${usgsId}, parameter ${parameterCode}: ${error.message}`);
    
    if (retries < CONFIG.MAX_RETRIES) {
      log(`Retrying in ${CONFIG.API_DELAY_MS * 2}ms...`);
      await sleep(CONFIG.API_DELAY_MS * 2);
      return fetchHistoricalDataWithRetry(usgsId, parameterCode, startDate, endDate, retries + 1);
    }
    
    return [];
  }
}

/**
 * Calculate median baseline from historical data
 */
function calculateMedianBaseline(values) {
  if (!values || values.length === 0) {
    return null;
  }
  
  // Convert to numbers and filter out invalid values
  const numericValues = values
    .map(v => parseFloat(v.value))
    .filter(v => !isNaN(v) && v > 0); // Remove negative, zero, and invalid values
  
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
  
  log(`Calculated median from ${numericValues.length} valid points: ${median.toFixed(3)}`);
  return median;
}

/**
 * Calculate accurate baselines for a single creek
 */
async function calculateAccurateCreekBaselines(creek) {
  log(`\n=== Processing ${creek.name} (${creek.usgs_id}) ===`);
  
  const endDate = new Date().toISOString().split('T')[0];
  const startDate = new Date(Date.now() - CONFIG.LOOKBACK_DAYS * 24 * 60 * 60 * 1000)
    .toISOString().split('T')[0];
  
  log(`Date range: ${startDate} to ${endDate}`);
  
  // Fetch depth data (parameter 00065 - Gage height)
  const depthData = await fetchHistoricalDataWithRetry(creek.usgs_id, '00065', startDate, endDate);
  await sleep(CONFIG.API_DELAY_MS);
  
  // Fetch flow data (parameter 00060 - Discharge)
  const flowData = await fetchHistoricalDataWithRetry(creek.usgs_id, '00060', startDate, endDate);
  await sleep(CONFIG.API_DELAY_MS);
  
  // Calculate baselines
  const baselineDepth = calculateMedianBaseline(depthData);
  const baselineFlow = calculateMedianBaseline(flowData);
  
  log(`Results:`);
  log(`  Depth baseline: ${baselineDepth ? baselineDepth.toFixed(3) + ' ft' : 'N/A'}`);
  log(`  Flow baseline: ${baselineFlow ? baselineFlow.toFixed(1) + ' cfs' : 'N/A'}`);
  
  return {
    creekId: creek.id,
    usgsId: creek.usgs_id,
    name: creek.name,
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
    // First check existing baselines to avoid overwriting good data
    const existingResult = await pool.query('SELECT baseline_depth, baseline_flow FROM creeks WHERE id = $1', [creekId]);
    
    if (existingResult.rows.length === 0) {
      log(`❌ Creek ${creekId} not found in database`);
      return false;
    }
    
    const existing = existingResult.rows[0];
    const updateData = {
      baseline_last_updated: new Date()
    };
    
    let hasUpdates = false;
    
    // Only update depth baseline if missing OR significantly different (>50% change)
    if (baselineDepth !== null) {
      if (!existing.baseline_depth) {
        updateData.baseline_depth = baselineDepth;
        hasUpdates = true;
        log(`📊 Adding missing depth baseline: ${baselineDepth.toFixed(3)}ft`);
      } else {
        const existingDepth = parseFloat(existing.baseline_depth);
        const difference = Math.abs(existingDepth - baselineDepth) / existingDepth;
        if (difference > 0.5) {
          updateData.baseline_depth = baselineDepth;
          hasUpdates = true;
          log(`📊 Updating depth baseline (${(difference * 100).toFixed(1)}% change): ${existingDepth}ft → ${baselineDepth.toFixed(3)}ft`);
        } else {
          log(`✓ Keeping existing depth baseline: ${existingDepth}ft (calculated: ${baselineDepth.toFixed(3)}ft, ${(difference * 100).toFixed(1)}% diff)`);
        }
      }
    }
    
    // Only update flow baseline if missing OR significantly different (>50% change)  
    if (baselineFlow !== null) {
      if (!existing.baseline_flow) {
        updateData.baseline_flow = baselineFlow;
        hasUpdates = true;
        log(`📊 Adding missing flow baseline: ${baselineFlow.toFixed(1)}cfs`);
      } else {
        const existingFlow = parseFloat(existing.baseline_flow);
        const difference = Math.abs(existingFlow - baselineFlow) / existingFlow;
        if (difference > 0.5) {
          updateData.baseline_flow = baselineFlow;
          hasUpdates = true;
          log(`📊 Updating flow baseline (${(difference * 100).toFixed(1)}% change): ${existingFlow}cfs → ${baselineFlow.toFixed(1)}cfs`);
        } else {
          log(`✓ Keeping existing flow baseline: ${existingFlow}cfs (calculated: ${baselineFlow.toFixed(1)}cfs, ${(difference * 100).toFixed(1)}% diff)`);
        }
      }
    }
    
    if (!hasUpdates) {
      log(`✓ No baseline updates needed for creek ${creekId} - existing data is adequate`);
      return true;
    }
    
    // Use raw SQL to avoid schema import issues
    const updateFields = Object.keys(updateData).map(key => `${key} = $${Object.keys(updateData).indexOf(key) + 2}`).join(', ');
    const values = [creekId, ...Object.values(updateData)];
    
    await pool.query(`UPDATE creeks SET ${updateFields} WHERE id = $1`, values);
    
    log(`✅ Updated baseline for creek ${creekId}`);
    return true;
    
  } catch (error) {
    log(`❌ Failed to update baseline for creek ${creekId}: ${error.message}`);
    return false;
  }
}

/**
 * Get all active creeks from database
 */
async function getAllActiveCreeks() {
  try {
    const result = await pool.query('SELECT id, usgs_id, name FROM creeks WHERE active = true ORDER BY name');
    return result.rows;
  } catch (error) {
    log(`Error fetching creeks: ${error.message}`);
    return [];
  }
}

/**
 * Calculate accurate baselines for all creeks
 */
async function calculateAllAccurateBaselines() {
  log('🚀 Starting accurate creek baseline calculation...');
  log(`Configuration:`);
  log(`  Lookback period: ${CONFIG.LOOKBACK_DAYS} days`);
  log(`  Minimum data points: ${CONFIG.MIN_DATA_POINTS}`);
  log(`  Batch size: ${CONFIG.BATCH_SIZE}`);
  log(`  API delay: ${CONFIG.API_DELAY_MS}ms`);
  
  try {
    // Get all active creeks
    const allCreeks = await getAllActiveCreeks();
    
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
          
          const baselines = await calculateAccurateCreekBaselines(creek);
          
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
          results.errors.push(`${creek.name} (${creek.usgs_id}): ${error.message}`);
        }
      }
      
      // Pause between batches
      if (i + CONFIG.BATCH_SIZE < allCreeks.length) {
        log(`⏳ Pausing 5 seconds between batches...`);
        await sleep(5000);
      }
    }
    
    // Final report
    log(`\n🎉 Accurate baseline calculation completed!`);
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
    
    log(`\n✅ Accurate baseline calculation process complete!`);
    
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
    await calculateAllAccurateBaselines();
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