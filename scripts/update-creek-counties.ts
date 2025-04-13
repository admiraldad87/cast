import { db } from "../db";
import { creeks, counties } from "../db/schema";
import { isNull, eq, and, like } from "drizzle-orm";

async function updateCreekCounties() {
  try {
    console.log("Starting creek county update process...");
    
    // Get all creeks without county_id
    const creeksWithoutCounty = await db
      .select()
      .from(creeks)
      .where(isNull(creeks.countyId));
    
    console.log(`Found ${creeksWithoutCounty.length} creeks without county information`);
    
    let updatedCount = 0;
    let failedCount = 0;
    
    for (const creek of creeksWithoutCounty) {
      try {
        // Extract county code from metadata if it exists
        if (!creek.metadata?.value?.timeSeries?.[0]?.sourceInfo?.siteProperty) {
          console.log(`No site property data for creek ${creek.id} (${creek.name})`);
          failedCount++;
          continue;
        }
        
        const siteInfo = creek.metadata.value.timeSeries[0].sourceInfo;
        const countyCd = siteInfo.siteProperty.find(p => p.name === "countyCd")?.value;
        const stateCd = siteInfo.siteProperty.find(p => p.name === "stateCd")?.value;
        
        if (!countyCd || !stateCd) {
          console.log(`Missing county or state code for creek ${creek.id} (${creek.name})`);
          failedCount++;
          continue;
        }
        
        // Remove leading zeros from county code to match our format
        const formattedCountyCd = countyCd.replace(/^0+/, '');
        const formattedStateCd = stateCd.replace(/^0+/, '');
        
        // Look up the county in our database
        const [countyMatch] = await db
          .select()
          .from(counties)
          .where(
            and(
              eq(counties.countyCode, formattedCountyCd),
              like(counties.stateCode, `%${formattedStateCd}%`)
            )
          )
          .limit(1);
        
        if (!countyMatch) {
          console.log(`No county match found for creek ${creek.id} (${creek.name}): ${stateCd}-${countyCd}`);
          failedCount++;
          continue;
        }
        
        // Update the creek with the county id
        await db
          .update(creeks)
          .set({ countyId: countyMatch.id })
          .where(eq(creeks.id, creek.id));
        
        console.log(`Updated creek ${creek.id} (${creek.name}) with county: ${countyMatch.countyName}, ${countyMatch.stateName}`);
        updatedCount++;
      } catch (error) {
        console.error(`Error processing creek ${creek.id} (${creek.name}):`, error);
        failedCount++;
      }
    }
    
    console.log("\nUpdate Complete:");
    console.log(`- Updated: ${updatedCount} creeks`);
    console.log(`- Failed: ${failedCount} creeks`);
    console.log(`- Total: ${creeksWithoutCounty.length} creeks\n`);
    
  } catch (error) {
    console.error("Error in creek county update process:", error);
    process.exit(1);
  }
}

// Run the function
updateCreekCounties();