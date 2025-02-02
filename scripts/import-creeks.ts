import fs from "fs/promises";
import path from "path";

async function importCreeks(jsonFilePath: string) {
  try {
    // Read and parse the JSON file
    const data = JSON.parse(
      await fs.readFile(path.resolve(jsonFilePath), "utf-8")
    );
    
    // Extract USGS site IDs from your JSON format
    // Note: Adjust this based on your actual JSON structure
    const sites = Array.isArray(data) ? data : [data];
    
    // Send to our bulk import endpoint
    const response = await fetch("http://localhost:3000/api/admin/creeks/bulk", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sites }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    
    // Log results
    console.log("\nImport Results:");
    console.log("--------------");
    console.log(`Successfully imported: ${result.success.length} creeks`);
    console.log(`Failed to import: ${result.failed.length} creeks`);
    
    if (result.failed.length > 0) {
      console.log("\nFailed imports:");
      result.failed.forEach(({ siteId, error }) => {
        console.log(`- Site ${siteId}: ${error}`);
      });
    }

    // Write results to a log file
    await fs.writeFile(
      `creek-import-results-${new Date().toISOString().split('T')[0]}.json`,
      JSON.stringify(result, null, 2)
    );

  } catch (error) {
    console.error("Error importing creeks:", error);
    process.exit(1);
  }
}

// Check if file path is provided
const jsonFilePath = process.argv[2];
if (!jsonFilePath) {
  console.error("Please provide the path to your JSON file");
  process.exit(1);
}

importCreeks(jsonFilePath);
