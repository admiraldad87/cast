/**
 * Master script to run all steps needed for USGS creek import:
 * 1. Update county data if needed
 * 2. Add new USGS creek locations
 */

import { exec } from 'child_process';
import { logger } from '../server/utils/logger';
import path from 'path';

// Flag to enable/disable county update - this is a one-time operation typically
const UPDATE_COUNTIES = false;

async function runScript(scriptPath: string): Promise<string> {
  const fullPath = path.resolve(__dirname, scriptPath);
  
  return new Promise((resolve, reject) => {
    logger.info(`Running script: ${scriptPath}`);
    
    exec(`npx tsx ${fullPath}`, (error, stdout, stderr) => {
      if (error) {
        logger.error(`Script execution error (${scriptPath}): ${error.message}`);
        return reject(error);
      }
      
      if (stderr) {
        logger.warn(`Script stderr (${scriptPath}): ${stderr}`);
      }
      
      logger.info(`Script completed (${scriptPath}) with output: ${stdout.substring(0, 200)}${stdout.length > 200 ? '...' : ''}`);
      resolve(stdout);
    });
  });
}

async function main() {
  try {
    logger.info('Starting USGS creek import process');
    
    // Step 1: Update county data if needed
    if (UPDATE_COUNTIES) {
      logger.info('Updating county data...');
      await runScript('update-county-data.ts');
    } else {
      logger.info('Skipping county data update');
    }
    
    // Step 2: Add USGS creek locations
    logger.info('Adding USGS creek locations...');
    await runScript('add-usgs-creeks.ts');
    
    logger.info('USGS creek import process completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error('Error in USGS creek import process:', error);
    process.exit(1);
  }
}

// Run the script
main();