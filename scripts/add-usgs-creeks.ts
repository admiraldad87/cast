/**
 * Script to add USGS Water Data API creek locations for specified states
 * 
 * This script will fetch all USGS creek locations for:
 * - Ohio
 * - Indiana
 * - Kentucky 
 * - Tennessee
 * - Pennsylvania
 * 
 * It will compare with existing creeks in the database and only add new ones.
 */

import fetch from 'node-fetch';
import { db } from '../db';
import { creeks, counties } from '../db/schema';
import { eq, or, inArray, sql } from 'drizzle-orm';
import { logger } from '../server/utils/logger';

// Define state codes to fetch
const TARGET_STATES = ['OH', 'IN', 'KY', 'TN', 'PA'];

// USGS Water Services API endpoint
const USGS_API_BASE = 'https://waterservices.usgs.gov/nwis/site';

// Parameters to limit to stream/river sites with real-time data
const USGS_PARAMS = {
  format: 'json',
  siteType: 'ST', // Stream site
  siteStatus: 'active', // Active sites only
  hasDataTypeCd: 'rt', // Sites with real-time data
  parameterCd: '00060,00065', // Discharge (00060) and Gage height (00065)
  seriesCatalogOutput: 'true',
  outputDataTypeCd: 'dv',
  period: 'P7D' // Sites with data in the last 7 days
};

// Interface for USGS API response
interface USGSSiteResponse {
  value: {
    timeSeries?: any[];
    queryInfo?: {
      note?: { value?: string; }[];
    };
    sitesData?: any;
    sites?: SiteData[];
  }
}

interface SiteData {
  siteName?: string;
  siteCode?: { value?: string; }[];
  geoLocation?: {
    geogLocation?: {
      latitude?: string;
      longitude?: string;
    }
  };
  county?: string;
  state?: string;
  siteSummary?: any;
  siteProperty?: { value?: string; name?: string; }[];
}

async function getCreekSites(stateCode: string): Promise<SiteData[]> {
  try {
    const url = new URL(USGS_API_BASE);
    
    // Add parameters to URL
    url.searchParams.append('format', USGS_PARAMS.format);
    url.searchParams.append('stateCd', stateCode);
    url.searchParams.append('siteType', USGS_PARAMS.siteType);
    url.searchParams.append('siteStatus', USGS_PARAMS.siteStatus);
    url.searchParams.append('hasDataTypeCd', USGS_PARAMS.hasDataTypeCd);
    url.searchParams.append('parameterCd', USGS_PARAMS.parameterCd);
    url.searchParams.append('seriesCatalogOutput', USGS_PARAMS.seriesCatalogOutput);
    url.searchParams.append('outputDataTypeCd', USGS_PARAMS.outputDataTypeCd);
    url.searchParams.append('period', USGS_PARAMS.period);
    
    logger.info(`Fetching creek data for state ${stateCode} from USGS API: ${url.toString()}`);
    
    const response = await fetch(url.toString());
    
    if (!response.ok) {
      throw new Error(`USGS API request failed with status ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json() as USGSSiteResponse;
    
    if (!data.value?.sites || data.value.sites.length === 0) {
      logger.warn(`No sites found for state ${stateCode}`);
      return [];
    }
    
    logger.info(`Found ${data.value.sites.length} sites for state ${stateCode}`);
    return data.value.sites;
  } catch (error) {
    logger.error(`Error fetching creek data for state ${stateCode}:`, error);
    throw error;
  }
}

async function getExistingCreeks(): Promise<string[]> {
  const existingCreeks = await db.select({ usgsId: creeks.usgsId }).from(creeks);
  return existingCreeks.map(creek => creek.usgsId);
}

async function getCountyIdByStateAndName(stateName: string, countyName: string): Promise<number | null> {
  try {
    // Some county names from USGS API might have "County" suffix - remove it if present
    const cleanCountyName = countyName.replace(/\s+County$/i, '');
    
    // Use SQL directly to avoid TypeScript issues with the query builder
    const { rows } = await db.execute(sql`
      SELECT id FROM counties 
      WHERE (county_name = ${cleanCountyName} OR county_name = ${cleanCountyName + ' County'})
      AND state_name = ${stateName}
      LIMIT 1
    `);
    
    if (rows && rows.length > 0) {
      return Number(rows[0].id);
    }
    
    return null;
  } catch (error) {
    logger.error(`Error finding county ID for ${countyName}, ${stateName}:`, error);
    return null;
  }
}

async function addNewCreeks() {
  try {
    logger.info('Starting to add new USGS creek locations');
    
    // Get existing creek USGS IDs to avoid duplicates
    const existingUsgsIds = await getExistingCreeks();
    logger.info(`Found ${existingUsgsIds.length} existing creeks in the database`);
    
    let totalNewCreeks = 0;
    
    // Process each state
    for (const stateCode of TARGET_STATES) {
      try {
        const sites = await getCreekSites(stateCode);
        
        // Lookup state name
        const stateName = getStateName(stateCode);
        
        // Filter to new sites only (not already in our database)
        const newSites = sites.filter(site => {
          const usgsId = site.siteCode?.[0]?.value;
          return usgsId && !existingUsgsIds.includes(usgsId);
        });
        
        logger.info(`Found ${newSites.length} new sites for state ${stateCode} (${stateName})`);
        
        // Process new sites in batches
        const batchSize = 25;
        for (let i = 0; i < newSites.length; i += batchSize) {
          const batch = newSites.slice(i, i + batchSize);
          logger.info(`Processing batch ${Math.floor(i / batchSize) + 1} of ${Math.ceil(newSites.length / batchSize)} for state ${stateCode}`);
          
          // Process each site in the batch
          for (const site of batch) {
            try {
              await processSite(site, stateName);
              totalNewCreeks++;
            } catch (error) {
              logger.error(`Error processing site:`, error);
              // Continue with next site even if one fails
            }
          }
        }
      } catch (error) {
        logger.error(`Error processing state ${stateCode}:`, error);
        // Continue with next state even if one fails
      }
    }
    
    logger.info(`Completed adding ${totalNewCreeks} new creek locations`);
  } catch (error) {
    logger.error('Error in addNewCreeks:', error);
    throw error;
  }
}

async function processSite(site: SiteData, stateName: string) {
  try {
    // Extract site data
    const usgsId = site.siteCode?.[0]?.value;
    const name = site.siteName;
    
    if (!usgsId || !name) {
      logger.warn(`Skipping site with missing USGS ID or name: ${JSON.stringify(site)}`);
      return;
    }
    
    // Extract county from site properties
    const countyProperty = site.siteProperty?.find(prop => prop.name === 'countyCd');
    let countyName = '';
    
    if (countyProperty?.value) {
      // County code is in format "STATE:COUNTY" - extract county part
      const countyParts = countyProperty.value.split(':');
      if (countyParts.length === 2) {
        // Look up the county name from our database using the county code
        const { rows } = await db.execute(sql`
          SELECT county_name FROM counties
          WHERE county_code = ${countyParts[1]}
          AND state_code = ${countyParts[0]}
          LIMIT 1
        `);
        
        if (rows && rows.length > 0 && rows[0].county_name) {
          countyName = String(rows[0].county_name);
        }
      }
    }
    
    // Get county ID
    let countyId: number | null = null;
    if (countyName) {
      const id = await getCountyIdByStateAndName(stateName, countyName);
      if (id !== null) {
        countyId = id;
      }
    }
    
    // Extract latitude and longitude
    const latitude = site.geoLocation?.geogLocation?.latitude;
    const longitude = site.geoLocation?.geogLocation?.longitude;
    
    // Insert new creek record
    const [newCreek] = await db
      .insert(creeks)
      .values({
        usgsId,
        name,
        countyId,
        latitude,
        longitude,
        active: true,
        lastUpdated: new Date(),
      })
      .returning();
    
    logger.info(`Added new creek: ${name} (${usgsId}) in ${countyName}, ${stateName}`);
    
    return newCreek;
  } catch (error) {
    logger.error(`Error processing site with USGS ID ${site.siteCode?.[0]?.value}:`, error);
    throw error;
  }
}

function getStateName(stateCode: string): string {
  const stateNames: Record<string, string> = {
    'OH': 'Ohio',
    'IN': 'Indiana',
    'KY': 'Kentucky',
    'TN': 'Tennessee',
    'PA': 'Pennsylvania'
  };
  
  return stateNames[stateCode] || stateCode;
}

// Main execution
async function main() {
  try {
    logger.info('Starting USGS creek addition script');
    await addNewCreeks();
    logger.info('USGS creek addition script completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error('Error in main function:', error);
    process.exit(1);
  }
}

// Run the script
main();