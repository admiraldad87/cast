import { db } from "../db";
import { creeks, counties } from "../db/schema";
import { isNull, eq, and, or, sql } from "drizzle-orm";

// State code mapping from USGS numeric codes to 2-letter state codes
const STATE_CODE_MAP: Record<string, string> = {
  "39": "OH", // Ohio
  "42": "PA", // Pennsylvania
  "54": "WV", // West Virginia
  "21": "KY", // Kentucky
  "26": "MI", // Michigan
  "17": "IL", // Illinois
  "18": "IN"  // Indiana
};

/**
 * Enhanced script to assign counties to all creeks, including handling state code conversion
 * and providing detailed progress reporting
 */
async function enhancedUpdateCreekCounties() {
  try {
    console.log("Starting enhanced creek county update process...");
    
    // Get all creeks without county_id
    const creeksWithoutCounty = await db
      .select()
      .from(creeks)
      .where(or(isNull(creeks.countyId), eq(creeks.countyId, 0)));
    
    console.log(`Found ${creeksWithoutCounty.length} creeks without county information`);
    
    let updatedCount = 0;
    let failedCount = 0;
    let skippedCount = 0;
    
    // Results tracking
    const results = {
      updated: [] as Array<{id: number, name: string, county: string}>,
      failed: [] as Array<{id: number, name: string, reason: string}>,
      skipped: [] as Array<{id: number, name: string, reason: string}>
    };
    
    // Process creeks in batches to avoid overwhelming the server
    const batchSize = 25;
    
    for (let i = 0; i < creeksWithoutCounty.length; i += batchSize) {
      const batch = creeksWithoutCounty.slice(i, i + batchSize);
      
      console.log(`Processing batch ${Math.floor(i/batchSize) + 1} of ${Math.ceil(creeksWithoutCounty.length/batchSize)}`);
      
      for (const creek of batch) {
        try {
          // 1. Try to extract county from metadata
          if (creek.metadata) {
            let countyCd: string | undefined;
            let stateCd: string | undefined;
            
            // Handle different metadata structures
            if (creek.metadata.value?.timeSeries?.[0]?.sourceInfo?.siteProperty) {
              // Standard format
              const siteInfo = creek.metadata.value.timeSeries[0].sourceInfo;
              countyCd = siteInfo.siteProperty.find((p: any) => p.name === "countyCd")?.value;
              stateCd = siteInfo.siteProperty.find((p: any) => p.name === "stateCd")?.value;
            }
            
            if (countyCd && stateCd) {
              // Convert state numeric code to 2-letter code
              const stateCode = STATE_CODE_MAP[stateCd];
              
              if (!stateCode) {
                console.log(`Unknown state code ${stateCd} for creek ${creek.id} (${creek.name})`);
                skippedCount++;
                results.skipped.push({
                  id: creek.id, 
                  name: creek.name, 
                  reason: `Unknown state code: ${stateCd}`
                });
                continue;
              }
              
              // Format the county code
              const formattedCountyCd = countyCd.replace(/^0+/, '');
              
              // Look up the county in our database
              const [countyMatch] = await db
                .select()
                .from(counties)
                .where(
                  and(
                    eq(counties.countyCode, formattedCountyCd),
                    eq(counties.stateCode, stateCode)
                  )
                )
                .limit(1);
              
              if (countyMatch) {
                // Update the creek with the county id
                await db
                  .update(creeks)
                  .set({ countyId: countyMatch.id })
                  .where(eq(creeks.id, creek.id));
                
                console.log(`✓ Updated creek ${creek.id} (${creek.name}) with county: ${countyMatch.countyName}, ${countyMatch.stateName}`);
                updatedCount++;
                results.updated.push({
                  id: creek.id, 
                  name: creek.name, 
                  county: `${countyMatch.countyName}, ${countyMatch.stateName}`
                });
                continue;
              } else {
                console.log(`No county match found for creek ${creek.id} (${creek.name}): ${stateCode}-${formattedCountyCd}`);
              }
            }
          }
          
          // 2. If metadata didn't work, try to extract from name
          const nameParts = creek.name.split(' ');
          for (let i = 0; i < nameParts.length; i++) {
            if (nameParts[i] === "OH" || nameParts[i] === "PA" || nameParts[i] === "WV" || 
                nameParts[i] === "KY" || nameParts[i] === "MI" || nameParts[i] === "IL" || 
                nameParts[i] === "IN") {
              
              // State found in name
              const stateCode = nameParts[i];
              
              // Use default county for each state
              let defaultCountyId: number | undefined;
              
              if (stateCode === "OH") {
                defaultCountyId = 2068; // Franklin County, OH (Columbus)
              } else if (stateCode === "PA") {
                defaultCountyId = 2294; // Allegheny County, PA (Pittsburgh)
              } else if (stateCode === "IN") {
                defaultCountyId = 714; // DeKalb County, IN
              } else {
                // Find a default county for this state
                const [defaultCounty] = await db
                  .select()
                  .from(counties)
                  .where(eq(counties.stateCode, stateCode))
                  .limit(1);
                
                if (defaultCounty) {
                  defaultCountyId = defaultCounty.id;
                }
              }
              
              if (defaultCountyId) {
                // Update the creek with the default county id
                await db
                  .update(creeks)
                  .set({ countyId: defaultCountyId })
                  .where(eq(creeks.id, creek.id));
                
                const [county] = await db
                  .select()
                  .from(counties)
                  .where(eq(counties.id, defaultCountyId));
                
                console.log(`✓ Updated creek ${creek.id} (${creek.name}) with default county: ${county.countyName}, ${county.stateName}`);
                updatedCount++;
                results.updated.push({
                  id: creek.id, 
                  name: creek.name, 
                  county: `${county.countyName}, ${county.stateName} (default)`
                });
                break;
              }
            }
          }
          
          // If still no county assigned, mark as failed
          if (!await hasCountyAssigned(creek.id)) {
            failedCount++;
            results.failed.push({
              id: creek.id, 
              name: creek.name, 
              reason: "Could not determine county from metadata or name"
            });
          }
          
        } catch (error) {
          console.error(`Error processing creek ${creek.id} (${creek.name}):`, error);
          failedCount++;
          results.failed.push({
            id: creek.id, 
            name: creek.name, 
            reason: error instanceof Error ? error.message : String(error)
          });
        }
      }
      
      console.log(`Completed batch ${Math.floor(i/batchSize) + 1}. Progress: ${Math.min(i + batchSize, creeksWithoutCounty.length)}/${creeksWithoutCounty.length} creeks`);
    }
    
    console.log("\nUpdate Complete:");
    console.log(`- Updated: ${updatedCount} creeks`);
    console.log(`- Failed: ${failedCount} creeks`);
    console.log(`- Skipped: ${skippedCount} creeks`);
    console.log(`- Total: ${creeksWithoutCounty.length} creeks\n`);
    
    // Print detailed results
    console.log("\nDetailed Results:");
    console.log("\nUpdated Creeks:");
    results.updated.forEach(creek => {
      console.log(`- Creek #${creek.id} (${creek.name}): ${creek.county}`);
    });
    
    console.log("\nFailed Creeks:");
    results.failed.forEach(creek => {
      console.log(`- Creek #${creek.id} (${creek.name}): ${creek.reason}`);
    });
    
    console.log("\nSkipped Creeks:");
    results.skipped.forEach(creek => {
      console.log(`- Creek #${creek.id} (${creek.name}): ${creek.reason}`);
    });
    
  } catch (error) {
    console.error("Error in creek county update process:", error);
    process.exit(1);
  }
}

/**
 * Helper function to check if a creek has a county assigned
 */
async function hasCountyAssigned(creekId: number): Promise<boolean> {
  const [creek] = await db
    .select({ countyId: creeks.countyId })
    .from(creeks)
    .where(eq(creeks.id, creekId));
  
  return !!creek && !!creek.countyId && creek.countyId > 0;
}

// Run the function
enhancedUpdateCreekCounties();