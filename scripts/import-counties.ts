import { db } from "@db";
import { counties } from "@db/schema";
import fetch from "node-fetch";

async function importCounties() {
  try {
    console.log("Downloading county data...");
    const response = await fetch("https://www2.census.gov/geo/docs/reference/codes/files/national_county.txt");
    const data = await response.text();

    console.log("Processing county data...");
    const counties_data = data.split("\n")
      .filter(line => line.trim()) // Remove empty lines
      .map(line => {
        const [stateCode, stateFips, countyFips, countyName, stateName] = line.split(",").map(s => s.trim());
        return {
          stateCode,
          stateName,
          countyCode: countyFips,
          countyName: countyName.replace(/"/g, ""), // Remove quotes if present
        };
      });

    console.log(`Inserting ${counties_data.length} counties...`);
    
    // Insert in batches of 100
    const batchSize = 100;
    for (let i = 0; i < counties_data.length; i += batchSize) {
      const batch = counties_data.slice(i, i + batchSize);
      await db.insert(counties).values(batch);
      console.log(`Inserted batch ${Math.floor(i / batchSize) + 1}...`);
    }

    console.log("County data import completed successfully!");
  } catch (error) {
    console.error("Error importing county data:", error);
    process.exit(1);
  }
}

importCounties();
