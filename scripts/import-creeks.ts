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

    // Set up the session token (URL decoded version of the provided token)
    const sessionId = "eyJhbGciOiJSUzI1NiIsImtpZCI6ImJaLV81ZyJ9.eyJpc3MiOiJodHRwczovL3Nlc3Npb24uZmlyZWJhc2UuZ29vZ2xlLmNvbS9yZXBsaXQtd2ViIiwicm9sZXMiOltdLCJhdWQiOiJyZXBsaXQtd2ViIiwiYXV0aF90aW1lIjoxNzM3ODUwNTk2LCJ1c2VyX2lkIjoic1lySnlqQ0NTSmJnTDdmdko0ZWJKdG9sS292MiIsInN1YiI6InNZckp5akNDU0piZ0w3ZnZKNGViSnRvbEtvdjIiLCJpYXQiOjE3MzgzNzY1MTEsImV4cCI6MTczODk4MTMxMSwiZW1haWwiOiJmaXNobnJlcGVhdEBnbWFpbC5jb20iLCJlbWFpbF92ZXJpZmllZCI6dHJ1ZSwicGhvbmVfbnVtYmVyIjoiKzE3NDA2NzIxNTE3IiwiZmlyZWJhc2UiOnsiaWRlbnRpdGllcyI6eyJnb29nbGUuY29tIjpbIjEwMTg4NzQyNzE4OTE4NDgzMzIzNiJdLCJlbWFpbCI6WyJmaXNobnJlcGVhdEBnbWFpbC5jb20iXSwicGhvbmUiOlsiKzE3NDA2NzIxNTE3Il19LCJzaWduX2luX3Byb3ZpZGVyIjoiZ29vZ2xlLmNvbSJ9fQ.oCnu4uk-72xgJJJVLjXgz8BRX21AmgAD9c1cv-2jXucQ7wY-AnjR5bTWXIlI9600ZsV3Roha28ydsNRV1D9E1dPqZWLaE8491va_Na6_WWC40TCqjIqVzrWU9tDXF3Eg0KAu0GdjyPDzMuLZ8JyuT8sQJz4fCDaau-7vJi6WmvPR_bFJiDieb41EEhsFMb03jF3l8W9DPZ6yrGEPD6N5SNIcWjHFIqGhr8QcVssZPAD0ls-VfD4bj18CtVvYkfjL7Ti60yAJUrAAiSf_WK5DEijbLj0Knc5dP-AlB2E4_sWuBzvuIVz1rQtuP3oSYvJ0uKn2RCnT9yAINveJNwApRA";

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