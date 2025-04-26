/**
 * Script to update county data for USGS creeks
 * 
 * This script ensures all counties for Ohio, Indiana, Kentucky, Tennessee, and Pennsylvania 
 * are properly represented in the database.
 */

import fetch from 'node-fetch';
import { db } from '../db';
import { counties } from '../db/schema';
import { eq, inArray } from 'drizzle-orm';
import { logger } from '../server/utils/logger';

// Define target states
const TARGET_STATES = [
  { code: 'OH', name: 'Ohio' },
  { code: 'IN', name: 'Indiana' },
  { code: 'KY', name: 'Kentucky' },
  { code: 'TN', name: 'Tennessee' },
  { code: 'PA', name: 'Pennsylvania' }
];

// USGS county code lookup URL
const USGS_COUNTY_URL = 'https://waterservices.usgs.gov/nwis/site/?format=rdb&countyCd=yes&stateCd=';

interface CountyData {
  stateCode: string;
  stateName: string;
  countyCode: string;
  countyName: string;
}

async function fetchCountyCodes(stateCode: string): Promise<CountyData[]> {
  try {
    logger.info(`Fetching county codes for state ${stateCode}`);
    
    const url = `${USGS_COUNTY_URL}${stateCode}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch county data: ${response.statusText}`);
    }
    
    const text = await response.text();
    
    // Parse the RDB format data
    // Format is tab-delimited with headers
    const lines = text.split('\n');
    
    // Find the line that starts with "state_cd" (header line)
    const headerLineIndex = lines.findIndex(line => line.startsWith('state_cd'));
    
    if (headerLineIndex === -1) {
      throw new Error('Header line not found in county data');
    }
    
    const headers = lines[headerLineIndex].split('\t');
    const stateCodeIndex = headers.indexOf('state_cd');
    const countyCodeIndex = headers.indexOf('county_cd');
    const countyNameIndex = headers.indexOf('county_nm');
    
    if (stateCodeIndex === -1 || countyCodeIndex === -1 || countyNameIndex === -1) {
      throw new Error('Required columns not found in county data');
    }
    
    // Find the state name for this state code
    const stateName = TARGET_STATES.find(state => state.code === stateCode)?.name || stateCode;
    
    // Process data lines (skip header and comment lines)
    const countyData: CountyData[] = [];
    
    for (let i = headerLineIndex + 2; i < lines.length; i++) {
      const line = lines[i].trim();
      
      if (line && !line.startsWith('#')) {
        const fields = line.split('\t');
        
        if (fields.length > Math.max(stateCodeIndex, countyCodeIndex, countyNameIndex)) {
          countyData.push({
            stateCode: fields[stateCodeIndex],
            stateName,
            countyCode: fields[countyCodeIndex],
            countyName: fields[countyNameIndex].replace(' County', '')
          });
        }
      }
    }
    
    logger.info(`Found ${countyData.length} counties for state ${stateCode}`);
    return countyData;
  } catch (error) {
    logger.error(`Error fetching county data for state ${stateCode}:`, error);
    throw error;
  }
}

async function updateCountyData() {
  try {
    logger.info('Starting county data update');
    
    // Fetch existing counties to avoid duplicates
    const existingCounties = await db.select().from(counties);
    logger.info(`Found ${existingCounties.length} counties in the database`);
    
    // Create a lookup map for existing counties
    const existingCountyMap = new Map();
    for (const county of existingCounties) {
      const key = `${county.stateCode}:${county.countyCode}`;
      existingCountyMap.set(key, county);
    }
    
    let totalNewCounties = 0;
    let totalUpdatedCounties = 0;
    
    // Process each state
    for (const state of TARGET_STATES) {
      try {
        const countyData = await fetchCountyCodes(state.code);
        
        // Insert or update counties
        for (const county of countyData) {
          const key = `${county.stateCode}:${county.countyCode}`;
          
          if (existingCountyMap.has(key)) {
            // County exists - update if needed
            const existingCounty = existingCountyMap.get(key);
            
            // Check if update is needed
            if (
              existingCounty.countyName !== county.countyName ||
              existingCounty.stateName !== county.stateName
            ) {
              await db
                .update(counties)
                .set({
                  countyName: county.countyName,
                  stateName: county.stateName
                })
                .where(
                  eq(counties.id, existingCounty.id)
                );
              
              totalUpdatedCounties++;
              logger.info(`Updated county: ${county.countyName}, ${county.stateName}`);
            }
          } else {
            // New county - insert
            await db
              .insert(counties)
              .values({
                stateCode: county.stateCode,
                stateName: county.stateName,
                countyCode: county.countyCode,
                countyName: county.countyName
              });
            
            totalNewCounties++;
            logger.info(`Added new county: ${county.countyName}, ${county.stateName}`);
          }
        }
      } catch (error) {
        logger.error(`Error processing state ${state.code}:`, error);
        // Continue with next state even if one fails
      }
    }
    
    logger.info(`County data update completed: ${totalNewCounties} new counties added, ${totalUpdatedCounties} counties updated`);
  } catch (error) {
    logger.error('Error updating county data:', error);
    throw error;
  }
}

// Main execution
async function main() {
  try {
    logger.info('Starting county data update script');
    await updateCountyData();
    logger.info('County data update script completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error('Error in main function:', error);
    process.exit(1);
  }
}

// Run the script
main();