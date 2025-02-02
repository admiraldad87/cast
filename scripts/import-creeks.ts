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

    // Get the server URL from environment or use the current domain
    const serverUrl = process.env.SERVER_URL || "https://3910f50e-4493-4eae-aa25-18297b465783-00-mfg2ofrohbc2.picard.replit.dev";
    const sessionCookie = process.env.SESSION_COOKIE;

    if (!sessionCookie) {
      console.error("\nNo SESSION_COOKIE environment variable found.");
      console.error("\nTo run the import:");
      console.error("1. Make sure you're logged in as admin in your browser");
      console.error("2. Get your session cookie from the browser's dev tools");
      console.error("3. Run the script with the cookie:");
      console.error('\nSESSION_COOKIE="connect.sid=your_cookie_value" npx tsx scripts/import-creeks.ts test-creeks.json\n');
      process.exit(1);
    }

    console.log("Making request to:", `${serverUrl}/api/admin/creeks/bulk`);
    console.log("Using session cookie:", sessionCookie);

    // Send to our bulk import endpoint with session cookie
    const response = await fetch(`${serverUrl}/api/admin/creeks/bulk`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Cookie": sessionCookie,
        // Add additional headers that might help with session validation
        "Origin": serverUrl,
        "Referer": `${serverUrl}/admin/creeks`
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
    console.log(`Successfully imported: ${result.success?.length || 0} creeks`);
    console.log(`Failed to import: ${result.failed?.length || 0} creeks`);

    if (result.failed?.length > 0) {
      console.log("\nFailed imports:");
      result.failed.forEach(({ siteId, error }: { siteId: string, error: string }) => {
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