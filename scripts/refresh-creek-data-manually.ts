/**
 * This script manually refreshes the creek cache and fetches fresh data from USGS API
 * Run with: npx tsx scripts/refresh-creek-data-manually.ts
 */

import { clearMetadataCache } from '../server/utils/creek-metadata-processor';
import { refreshAllCreekCaches } from '../server/utils/creek-cache';

async function refreshCreekData() {
  try {
    console.log('Starting creek data refresh...');
    
    // Clear the metadata cache to force fresh fetches from USGS API
    clearMetadataCache();
    console.log('Metadata cache cleared');
    
    // Refresh all creek caches
    console.log('Refreshing all creek caches...');
    await refreshAllCreekCaches({ minimal: false });
    
    console.log('Creek data refresh completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error refreshing creek data:', error);
    process.exit(1);
  }
}

// Run the refresh
refreshCreekData();