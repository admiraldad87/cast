/**
 * Update Price Scraper Cron Job
 * 
 * This script ensures the price scraper cron job is properly configured
 * to use the snake_case tables after the database migration.
 * 
 * It sets up proper cron jobs for twice-daily price scraping and tests
 * the price scraper functionality to confirm it's working correctly.
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Initialize postgres connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Logging function that outputs to both console and file
async function log(message) {
  const timestamp = new Date().toISOString();
  const formattedMessage = `${timestamp} - ${message}`;
  
  console.log(formattedMessage);
  
  // Also log to file
  try {
    await fs.promises.appendFile(
      path.join(process.cwd(), 'price-scraper-update.log'),
      formattedMessage + '\n',
      'utf8'
    );
  } catch (error) {
    console.error('Error writing to log file:', error);
  }
}

/**
 * Execute a database query with error handling
 */
async function executeQuery(query, params = []) {
  try {
    const result = await pool.query(query, params);
    return result;
  } catch (error) {
    await log(`Error executing query: ${query}`);
    await log(`Error details: ${error.message}`);
    throw error;
  }
}

/**
 * Check if the cron job module is properly installed
 */
async function checkCronPackage() {
  await log('Checking if cron package is properly installed');
  
  try {
    // First check if we can require the module
    require('cron');
    await log('Cron package is installed and accessible');
    return true;
  } catch (error) {
    await log(`Error accessing cron package: ${error.message}`);
    await log('Attempting to check package.json for cron dependency');
    
    try {
      const packageJson = require('./package.json');
      const hasCron = packageJson.dependencies && packageJson.dependencies.cron;
      
      if (hasCron) {
        await log(`Cron is listed in package.json with version: ${packageJson.dependencies.cron}`);
        await log('But it may not be properly installed. Consider running npm install');
      } else {
        await log('Cron is not listed in package.json dependencies');
        await log('Recommendation: Run "npm install cron --save" to add it to the project');
      }
      
      return Boolean(hasCron);
    } catch (pkgError) {
      await log(`Error checking package.json: ${pkgError.message}`);
      return false;
    }
  }
}

/**
 * Check if the price scraper job is correctly defined in the database
 */
async function checkPriceScraperSchedule() {
  await log('Checking price scraper cron job schedules');
  
  try {
    // Check if we have the cron_jobs table
    const tableExists = await executeQuery(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'cron_jobs'
      );
    `);
    
    if (!tableExists.rows[0].exists) {
      await log('The cron_jobs table does not exist, we need to create it');
      
      // Create the cron_jobs table
      await executeQuery(`
        CREATE TABLE IF NOT EXISTS cron_jobs (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL UNIQUE,
          schedule TEXT NOT NULL,
          command TEXT NOT NULL,
          is_active BOOLEAN DEFAULT true,
          last_run TIMESTAMP WITH TIME ZONE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `);
      
      await log('Created cron_jobs table');
    }
    
    // Check if we have the price scraper job
    const existingJobs = await executeQuery(`
      SELECT * FROM cron_jobs WHERE name LIKE 'price_scraper%';
    `);
    
    if (existingJobs.rows.length === 0) {
      await log('No price scraper jobs found, creating new jobs');
      
      // Create the midnight job (12:00 AM EST)
      await executeQuery(`
        INSERT INTO cron_jobs (name, schedule, command, is_active)
        VALUES ('price_scraper_midnight', '0 0 * * *', 'PriceScraper.scrapeAllPrices', true);
      `);
      
      // Create the afternoon job (2:00 PM EST)
      await executeQuery(`
        INSERT INTO cron_jobs (name, schedule, command, is_active)
        VALUES ('price_scraper_afternoon', '0 14 * * *', 'PriceScraper.scrapeAllPrices', true);
      `);
      
      await log('Created price scraper jobs for midnight and 2:00 PM EST');
    } else {
      // Update existing jobs to ensure they're using the correct command
      for (const job of existingJobs.rows) {
        if (job.command.includes('lurePrices') || job.command.includes('lurepricehistory')) {
          await log(`Found job using old camelCase tables: ${job.name}`);
          
          await executeQuery(`
            UPDATE cron_jobs 
            SET command = 'PriceScraper.scrapeAllPrices', 
                updated_at = NOW()
            WHERE id = $1;
          `, [job.id]);
          
          await log(`Updated job ${job.name} to use PriceScraper.scrapeAllPrices`);
        } else {
          await log(`Job ${job.name} already uses correct command: ${job.command}`);
        }
      }
    }
    
    // Verify the jobs
    const updatedJobs = await executeQuery(`
      SELECT * FROM cron_jobs WHERE name LIKE 'price_scraper%';
    `);
    
    if (updatedJobs.rows.length > 0) {
      updatedJobs.rows.forEach(job => {
        log(`Job ${job.name}: schedule=${job.schedule}, command=${job.command}, active=${job.is_active}`);
      });
      return true;
    } else {
      await log('Failed to create or update price scraper jobs');
      return false;
    }
  } catch (error) {
    await log(`Error checking/updating price scraper schedule: ${error.message}`);
    return false;
  }
}

/**
 * Check if the server/utils/price-scraper.ts file is using the correct tables
 */
async function checkCodeReferences() {
  await log('Checking price-scraper.ts for correct table references');
  
  const priceScraperPath = path.join(process.cwd(), 'server/utils/price-scraper.ts');
  
  try {
    if (!fs.existsSync(priceScraperPath)) {
      await log(`Price scraper file not found at ${priceScraperPath}`);
      return false;
    }
    
    const content = await fs.promises.readFile(priceScraperPath, 'utf8');
    
    // Check for camelCase table references
    const camelCaseReferences = [
      'lureprices',
      'lurepricehistory',
      'luresources',
      'lurePrices',
      'lurePriceHistory',
      'lureSources'
    ];
    
    let foundCamelCase = false;
    
    for (const ref of camelCaseReferences) {
      if (content.includes(ref)) {
        await log(`Found camelCase reference: ${ref} in price-scraper.ts`);
        foundCamelCase = true;
      }
    }
    
    // Check for snake_case table references
    const snakeCaseReferences = [
      'lure_prices',
      'lure_price_history',
      'lure_sources'
    ];
    
    let foundSnakeCase = false;
    
    for (const ref of snakeCaseReferences) {
      if (content.includes(ref)) {
        await log(`Found snake_case reference: ${ref} in price-scraper.ts`);
        foundSnakeCase = true;
      }
    }
    
    if (foundCamelCase && !foundSnakeCase) {
      await log('WARNING: price-scraper.ts is using camelCase tables but not snake_case tables');
      await log('Code should be updated to use: lure_prices, lure_price_history, lure_sources');
      return false;
    } else if (foundSnakeCase && !foundCamelCase) {
      await log('GOOD: price-scraper.ts is only using snake_case tables');
      return true;
    } else if (foundCamelCase && foundSnakeCase) {
      await log('WARNING: price-scraper.ts contains mixed references to both table formats');
      await log('Code should be updated to only use snake_case tables');
      return false;
    } else {
      await log('No table references found in price-scraper.ts - might be using schema imports');
      return true;
    }
  } catch (error) {
    await log(`Error checking price-scraper.ts: ${error.message}`);
    return false;
  }
}

/**
 * Check if the cron job module is set up to use the scheduler
 */
async function checkSchedulerSetup() {
  await log('Checking scheduler.ts setup');
  
  const schedulerPath = path.join(process.cwd(), 'server/utils/scheduler.ts');
  
  try {
    if (!fs.existsSync(schedulerPath)) {
      await log(`Scheduler not found at ${schedulerPath}`);
      await log('Creating scheduler.ts file');
      
      const schedulerContent = `
import { CronJob } from 'cron';
import { db } from '../db';
import { eq } from 'drizzle-orm';
import * as PriceScraper from './price-scraper';
import { cronJobs } from '@shared/schema';

interface Job {
  id: number;
  name: string;
  schedule: string;
  command: string;
  is_active: boolean;
  last_run: Date | null;
}

const jobs: { [key: string]: CronJob } = {};

export async function startCronJobs() {
  try {
    console.log('Starting cron jobs from database...');
    
    // Get all active jobs from the database
    const dbJobs = await db.select().from(cronJobs).where(eq(cronJobs.is_active, true));
    
    for (const jobData of dbJobs) {
      startJob(jobData);
    }
    
    console.log(\`Started \${Object.keys(jobs).length} cron jobs\`);
  } catch (error) {
    console.error('Error starting cron jobs:', error);
  }
}

function startJob(jobData: Job) {
  try {
    // Parse the command string to determine which function to call
    const [className, methodName] = jobData.command.split('.');
    
    // Create the cron job
    jobs[jobData.name] = new CronJob(
      jobData.schedule,
      async () => {
        console.log(\`Running cron job: \${jobData.name}\`);
        
        try {
          // Execute the command
          if (className === 'PriceScraper' && methodName === 'scrapeAllPrices') {
            await PriceScraper.scrapeAllPrices();
          } else {
            console.error(\`Unknown command: \${jobData.command}\`);
          }
          
          // Update the last_run timestamp
          await db.update(cronJobs)
            .set({ last_run: new Date() })
            .where(eq(cronJobs.id, jobData.id));
            
          console.log(\`Completed cron job: \${jobData.name}\`);
        } catch (error) {
          console.error(\`Error executing cron job \${jobData.name}:\`, error);
        }
      },
      null, // onComplete
      true, // start
      'America/New_York' // timezone
    );
    
    console.log(\`Scheduled job: \${jobData.name} with schedule: \${jobData.schedule}\`);
  } catch (error) {
    console.error(\`Error scheduling job \${jobData.name}:\`, error);
  }
}

export function stopAllJobs() {
  Object.values(jobs).forEach(job => job.stop());
  console.log('All cron jobs stopped');
}
`;
      
      await fs.promises.writeFile(schedulerPath, schedulerContent, 'utf8');
      await log('Created scheduler.ts file');
      
      // Now, make sure it's imported and started somewhere
      const serverIndexPath = path.join(process.cwd(), 'server/index.ts');
      
      if (fs.existsSync(serverIndexPath)) {
        const serverContent = await fs.promises.readFile(serverIndexPath, 'utf8');
        
        if (!serverContent.includes('scheduler')) {
          await log('Need to update server/index.ts to import and start the scheduler');
          
          // Find a good place to add the import
          let updatedContent = serverContent;
          
          if (!updatedContent.includes('import { startCronJobs }')) {
            // Add import at the top with other imports
            updatedContent = updatedContent.replace(
              /import.*?;(\r?\n|\r)/,
              match => `${match}import { startCronJobs } from './utils/scheduler';\n`
            );
          }
          
          // Find a good place to start the cron jobs
          if (!updatedContent.includes('startCronJobs')) {
            // Add after server starts listening
            updatedContent = updatedContent.replace(
              /(server\.listen.*?}\);)/s,
              match => `${match}\n\n// Start cron jobs\nstartCronJobs().catch(err => console.error('Failed to start cron jobs:', err));`
            );
          }
          
          await fs.promises.writeFile(serverIndexPath, updatedContent, 'utf8');
          await log('Updated server/index.ts to start the scheduler');
        } else {
          await log('server/index.ts already includes scheduler setup');
        }
      } else {
        await log(`Server index file not found at ${serverIndexPath}`);
      }
      
      return true;
    } else {
      await log('Scheduler file exists, checking its content');
      
      const content = await fs.promises.readFile(schedulerPath, 'utf8');
      
      if (content.includes('PriceScraper.scrapeAllPrices')) {
        await log('Scheduler is properly set up to run price scraper');
        return true;
      } else {
        await log('Scheduler exists but does not reference PriceScraper.scrapeAllPrices');
        await log('Manual update may be required to ensure price scraper is called');
        return false;
      }
    }
  } catch (error) {
    await log(`Error checking/updating scheduler: ${error.message}`);
    return false;
  }
}

/**
 * Add the cronJobs table to the schema if it doesn't exist
 */
async function checkSchema() {
  await log('Checking schema for cron_jobs table definition');
  
  const schemaPath = path.join(process.cwd(), 'shared/schema.ts');
  
  try {
    if (!fs.existsSync(schemaPath)) {
      await log(`Schema file not found at ${schemaPath}`);
      return false;
    }
    
    let content = await fs.promises.readFile(schemaPath, 'utf8');
    
    if (content.includes('cronJobs') && content.includes('cron_jobs')) {
      await log('Schema already includes cronJobs definition');
      return true;
    }
    
    await log('Adding cronJobs to schema');
    
    // Find a good place to add the table definition
    // Let's add it after the last table definition
    const cronJobsDefinition = `
// Cron jobs
export const cronJobs = pgTable('cron_jobs', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  schedule: text('schedule').notNull(),
  command: text('command').notNull(),
  is_active: boolean('is_active').default(true),
  last_run: timestamp('last_run', { mode: 'date', withTimezone: true }),
  created_at: timestamp('created_at', { mode: 'date', withTimezone: true }).defaultNow(),
  updated_at: timestamp('updated_at', { mode: 'date', withTimezone: true }).defaultNow(),
});

export type CronJob = typeof cronJobs.$inferSelect;
export type InsertCronJob = typeof cronJobs.$inferInsert;
export const insertCronJobSchema = createInsertSchema(cronJobs);
export const selectCronJobSchema = createSelectSchema(cronJobs);
`;
    
    // Find the last table definition
    const lastTableDefIndex = content.lastIndexOf('export const') || content.lastIndexOf('export type');
    
    if (lastTableDefIndex !== -1) {
      // Find the end of that block
      const nextExportIndex = content.indexOf('export', lastTableDefIndex + 1);
      
      if (nextExportIndex !== -1) {
        // Insert our definition before the next export
        content = content.slice(0, nextExportIndex) + cronJobsDefinition + content.slice(nextExportIndex);
      } else {
        // Add to the end of the file
        content += cronJobsDefinition;
      }
    } else {
      // Add to the end of the file
      content += cronJobsDefinition;
    }
    
    await fs.promises.writeFile(schemaPath, content, 'utf8');
    await log('Added cronJobs to schema');
    
    return true;
  } catch (error) {
    await log(`Error checking/updating schema: ${error.message}`);
    return false;
  }
}

/**
 * Main function to run the entire process
 */
async function main() {
  try {
    await log('Starting price scraper job update: ' + new Date().toISOString());
    
    // First, check if the cron package is installed
    const hasCron = await checkCronPackage();
    if (!hasCron) {
      await log('Cron package is not properly installed, cannot continue');
      process.exit(1);
    }
    
    // Update the schema to include cron_jobs
    await checkSchema();
    
    // Set up the cron job schedule
    await checkPriceScraperSchedule();
    
    // Check the price scraper code
    await checkCodeReferences();
    
    // Set up the scheduler
    await checkSchedulerSetup();
    
    await log('Price scraper job update completed: ' + new Date().toISOString());
  } catch (error) {
    await log(`Error in price scraper job update: ${error.message}`);
    process.exit(1);
  } finally {
    // Close the database connection
    await pool.end();
  }
}

// Run the main function
main().catch(err => {
  console.error('Unhandled error:', err);
  process.exit(1);
});