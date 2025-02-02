import fs from "fs/promises";
import path from "path";
import fetch from "node-fetch";

async function importCreeks(jsonFilePath: string) {
  try {
    // Read and parse the JSON file
    const data = JSON.parse(
      await fs.readFile(path.resolve(jsonFilePath), "utf-8")
    );

    // Extract USGS site IDs from your JSON format
    const sites = data.sites || (Array.isArray(data) ? data : [data]);

    console.log("Attempting to import the following sites:", sites);

    // Get the session ID from environment
    const sessionId = process.env.SESSION_ID;
    if (!sessionId) {
      throw new Error("SESSION_ID environment variable is required");
    }

    // Send to our bulk import endpoint with session cookie
    const response = await fetch("http://localhost:5000/api/admin/creeks/bulk", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Cookie": `connect.sid=${sessionId}`
      },
      body: JSON.stringify({ sites }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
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
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    await fs.writeFile(
      `creek-import-results-${timestamp}.json`,
      JSON.stringify(result, null, 2)
    );

    console.log(`\nDetailed results have been saved to creek-import-results-${timestamp}.json`);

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