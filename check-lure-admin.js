/**
 * Check Lure Admin
 * 
 * This script tests the lure admin interfaces by making direct SQL queries
 * to verify which tables each interface is using. It helps identify why 
 * some admin pages are broken due to inconsistent table naming.
 */

import { Pool } from 'pg';
import axios from 'axios';
import fs from 'fs';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Initialize postgres connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Helper to execute SQL queries
async function executeQuery(query, params = []) {
  try {
    const result = await pool.query(query, params);
    return result;
  } catch (error) {
    console.error(`Error executing query: ${query}`);
    console.error(`Error details: ${error.message}`);
    throw error;
  }
}

// Helper to log results
function log(message) {
  console.log(message);
  fs.appendFileSync('lure-admin-check.log', message + '\n');
}

// Check which tables exist and their record counts
async function checkTables() {
  log('=== Checking lure-related tables ===');
  
  const tables = [
    'luresources', 'lure_sources',
    'lureprices', 'lure_prices',
    'lurepricehistory', 'lure_price_history',
    'lures', 'lure_categories', 'lure_brands'
  ];
  
  for (const table of tables) {
    try {
      const result = await executeQuery(`SELECT COUNT(*) FROM ${table}`);
      log(`${table}: ${result.rows[0].count} records`);
    } catch (error) {
      log(`${table}: Error - ${error.message}`);
    }
  }
}

// Check which tables the API endpoints are using
async function checkApiEndpoints() {
  log('\n=== Checking API endpoints ===');
  
  // Define endpoints to test
  const endpoints = [
    '/api/admin/tackle-sources/test',
    '/api/admin/tackle-sources',
    '/api/lure-prices/top',
    '/api/lures'
  ];
  
  for (const endpoint of endpoints) {
    try {
      log(`Testing endpoint: ${endpoint}`);
      
      // Simulate what SQL would be executed
      let tableQuery;
      
      if (endpoint === '/api/admin/tackle-sources/test') {
        log('This endpoint should use the lure_sources table from schema');
      }
      else if (endpoint === '/api/admin/tackle-sources') {
        tableQuery = `
          SELECT sql FROM 
          (
            SELECT sql, calls 
            FROM pg_stat_statements 
            WHERE query LIKE '%FROM lure_sources%' OR query LIKE '%FROM lureSources%'
            ORDER BY calls DESC
            LIMIT 5
          ) AS recent;
        `;
      }
      else if (endpoint === '/api/lure-prices/top') {
        tableQuery = `
          SELECT sql FROM 
          (
            SELECT sql, calls 
            FROM pg_stat_statements 
            WHERE query LIKE '%FROM lure_prices%' OR query LIKE '%FROM lurePrices%'
            ORDER BY calls DESC
            LIMIT 5
          ) AS recent;
        `;
      }
      else if (endpoint === '/api/lures') {
        tableQuery = `
          SELECT sql FROM 
          (
            SELECT sql, calls 
            FROM pg_stat_statements 
            WHERE query LIKE '%FROM lures%' 
            ORDER BY calls DESC
            LIMIT 5
          ) AS recent;
        `;
      }
      
      if (tableQuery) {
        try {
          const result = await executeQuery(tableQuery);
          if (result.rows.length > 0) {
            log(`SQL queries found for ${endpoint}:`);
            result.rows.forEach((row, i) => {
              log(`Query ${i+1}: ${row.sql}`);
            });
          } else {
            log(`No SQL queries found for ${endpoint}`);
          }
        } catch (error) {
          log(`Error checking queries for ${endpoint}: ${error.message}`);
        }
      }
      
      // Directly check database for tackle_sources vs lure_sources
      if (endpoint === '/api/admin/tackle-sources') {
        try {
          // Check if tackle_sources exists separately from lure_sources
          const tackleSourcesResult = await executeQuery(`
            SELECT EXISTS (
              SELECT FROM information_schema.tables 
              WHERE table_schema = 'public' 
              AND table_name = 'tackle_sources'
            );
          `);
          
          log(`tackle_sources table exists: ${tackleSourcesResult.rows[0].exists}`);
          
          // Check table that backend is using for this endpoint
          const backendResult = await executeQuery(`
            SELECT table_name 
            FROM information_schema.columns 
            WHERE column_name = 'name' 
            AND table_name IN ('lure_sources', 'lureSources', 'tackle_sources');
          `);
          
          log(`Tables with 'name' column that could be used by this endpoint:`);
          backendResult.rows.forEach(row => log(`- ${row.table_name}`));
        } catch (error) {
          log(`Error checking tackle_sources: ${error.message}`);
        }
      }
    } catch (error) {
      log(`Error testing endpoint ${endpoint}: ${error.message}`);
    }
  }
}

// Check if the price scraper cronjob is active
async function checkPriceScraper() {
  log('\n=== Checking price scraper configuration ===');
  
  try {
    // Get config for price scraper from database
    const configResult = await executeQuery(`
      SELECT * FROM lure_scraping_logs 
      ORDER BY id DESC 
      LIMIT 5;
    `);
    
    if (configResult.rows.length > 0) {
      log(`Found ${configResult.rows.length} recent scraping logs in lure_scraping_logs`);
      log(`Most recent log: ${JSON.stringify(configResult.rows[0], null, 2)}`);
    } else {
      log('No recent scraping logs found in lure_scraping_logs');
    }
    
    // Check if there's an alternative camelCase table
    try {
      const altConfigResult = await executeQuery(`
        SELECT * FROM lurescrapinglogs 
        ORDER BY id DESC 
        LIMIT 5;
      `);
      
      if (altConfigResult.rows.length > 0) {
        log(`Found ${altConfigResult.rows.length} recent scraping logs in lurescrapinglogs (camelCase)`);
        log(`Most recent log: ${JSON.stringify(altConfigResult.rows[0], null, 2)}`);
      } else {
        log('No recent scraping logs found in lurescrapinglogs (camelCase)');
      }
    } catch (error) {
      log(`Error checking lurescrapinglogs: ${error.message}`);
    }
  } catch (error) {
    log(`Error checking price scraper: ${error.message}`);
  }
}

// Main function 
async function main() {
  try {
    log('Starting lure admin check: ' + new Date().toISOString());
    
    await checkTables();
    await checkApiEndpoints();
    await checkPriceScraper();
    
    log('\nCheck completed: ' + new Date().toISOString());
  } catch (error) {
    log(`Check failed with error: ${error.message}`);
  } finally {
    // Close the database connection
    await pool.end();
  }
}

// Execute the main function
main();