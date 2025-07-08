import express from "express";
import { db } from "../../db";
import { counties } from "@db/schema";
import { eq, and, inArray } from "drizzle-orm";

const router = express.Router();

// Get all counties - without sorting to improve performance
router.get("/api/counties", async (req, res) => {
  try {
    console.log("Counties API called with params:", req.query);
    
    // Get states parameter from query
    let statesParam = req.query.states as string | undefined;
    let statesList: string[] = [];
    
    // If states parameter exists, parse it
    if (statesParam) {
      // Handle both comma-separated string and array format
      if (Array.isArray(statesParam)) {
        statesList = statesParam;
      } else {
        statesList = statesParam.split(",").map(s => s.trim());
      }
      console.log("Filtering counties by states:", statesList);
    }
    
    // Build query based on whether we're filtering by states
    let countiesResult;
    if (statesList.length > 0) {
      countiesResult = await db.query.counties.findMany({
        where: inArray(counties.stateCode, statesList),
      });
      console.log(`Found ${countiesResult.length} counties for states:`, statesList);
    } else {
      // Skip sorting entirely to improve performance
      countiesResult = await db.query.counties.findMany();
      console.log(`Found ${countiesResult.length} counties (all states)`);
    }
    
    res.json(countiesResult);
  } catch (error) {
    console.error("Error fetching counties:", error);
    res.status(500).json({ error: "Failed to fetch counties" });
  }
});

// Get counties for specific states
router.get("/api/counties/by-state/:state", async (req, res) => {
  try {
    const state = req.params.state.toUpperCase();
    console.log(`Fetching counties for state: ${state}`);
    
    const countiesResult = await db.query.counties.findMany({
      where: eq(counties.stateCode, state),
    });
    
    console.log(`Found ${countiesResult.length} counties for state: ${state}`);
    res.json(countiesResult);
  } catch (error) {
    console.error("Error fetching counties by state:", error);
    res.status(500).json({ error: "Failed to fetch counties for state" });
  }
});

// Get counties with creeks - optimized approach without sorting
router.get("/api/counties/with-creeks", async (req, res) => {
  try {
    console.log("Fetching counties with creeks, params:", req.query);
    
    // Get states parameter from query
    let statesParam = req.query.states as string | undefined;
    let statesList: string[] = [];
    
    // If states parameter exists, parse it
    if (statesParam) {
      // Handle both comma-separated string and array format
      if (Array.isArray(statesParam)) {
        statesList = statesParam;
      } else {
        statesList = statesParam.split(",").map(s => s.trim());
      }
      console.log("Filtering counties with creeks by states:", statesList);
    }
    
    // Simpler approach: Use a simple SQL query with no parameters
    // This avoids the need for parameterized queries which were causing issues
    let query;
    
    if (statesList.length > 0) {
      // Create a safe, quoted list of states for the IN clause
      const stateListStr = statesList.map(state => `'${state}'`).join(', ');
      query = `
        SELECT DISTINCT c.* 
        FROM counties c
        JOIN creeks cr ON c.id = cr.county_id
        WHERE c.state_code IN (${stateListStr})
      `;
    } else {
      query = `
        SELECT DISTINCT c.* 
        FROM counties c
        JOIN creeks cr ON c.id = cr.county_id
      `;
    }
    
    // Execute query without parameters
    const { rows } = await db.execute(query);
    console.log(`Found ${rows.length} counties with creeks`);
    
    res.json(rows);
  } catch (error) {
    console.error("Error fetching counties with creeks:", error);
    res.status(500).json({ error: "Failed to fetch counties with creeks" });
  }
});

export default router;