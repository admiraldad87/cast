/**
 * Complete USGS Creek Import Script
 * 
 * This script performs the full import process:
 * 1. Updates county data for all target states
 * 2. Adds all USGS creek locations for target states
 * 
 * Target states:
 * - Ohio
 * - Indiana 
 * - Kentucky
 * - Tennessee
 * - Pennsylvania
 */
import { logger } from '../server/utils/logger';
import { execSync } from 'child_process';

// Main function to run the import process
async function runImport() {
  try {
    logger.info('Starting USGS creek import process');
    
    // Step 1: Update county data
    logger.info('Step 1: Updating county data');
    execSync('npx tsx scripts/update-county-data.ts', { stdio: 'inherit' });
    
    // Step 2: Add USGS creek locations
    logger.info('Step 2: Adding USGS creek locations');
    execSync('npx tsx scripts/add-usgs-creeks.ts', { stdio: 'inherit' });
    
    logger.info('USGS creek import process completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error('Error in USGS creek import process:', error);
    process.exit(1);
  }
}

// Run the import process
runImport();