import { BerkleyScraper } from './lure-scrapers.js';
import { WalmartScraper } from './walmart-scraper.js';
import { db } from '../db.js';
import { lures, lureSources, lurePrices } from '../../shared/lure-schema.js';
import { normalizeScrapedLure } from '../../shared/lure-mapping.js';
import { eq, sql } from 'drizzle-orm';
import cron from 'node-cron';

const sources = [
  new BerkleyScraper(),
  new WalmartScraper()
];

async function syncAllLures() {
  for (const source of sources) {
    try {
      console.log(`\n🔄 Syncing lures from ${source.name}...`);
      const luresData = await source.scrapeLures();
      for (const lure of luresData) {
        try {
          // Normalize and map scraped data to database schema
          const normalizedData = normalizeScrapedLure({
            ...lure,
            source: source.name
          });

          const sourceId = await getSourceId(source);

          // Check if lure already exists (by external ID or name + brand)
          let [existingLure] = await db.select().from(lures)
            .where(sql`${eq(lures.externalId, normalizedData.externalId)}`);

          if (!existingLure) {
            // Insert new lure with properly mapped data
            [existingLure] = await db.insert(lures).values({
              name: normalizedData.name,
              brand: normalizedData.brand,
              model: normalizedData.model,
              type: normalizedData.type,
              description: normalizedData.description,
              imageUrl: normalizedData.imageUrl,
              weight: normalizedData.weight,
              length: normalizedData.length,
              colors: normalizedData.colors,
              waterType: normalizedData.waterType,
              depthRange: normalizedData.depthRange,
              bestSeasons: normalizedData.bestSeasons,
              targetSpecies: normalizedData.targetSpecies,
              sourceId: sourceId,
              externalId: normalizedData.externalId,
              sourceUrl: normalizedData.sourceUrl,
              isVerified: false,
              isUserSubmitted: false
            }).returning();
          }

          // Insert or update price tracking
          await db.insert(lurePrices).values({
            lureId: existingLure.id,
            sourceId: sourceId,
            price: normalizedData.price.toString(),
            currency: 'USD',
            isInStock: normalizedData.inStock,
            productUrl: normalizedData.sourceUrl,
            lastChecked: new Date()
          });

        } catch (lureError) {
          console.error(`❌ Error processing lure ${lure.name}:`, lureError);
        }
      }
      console.log(`✅ Synced ${luresData.length} lures from ${source.name}`);
    } catch (error) {
      console.error(`❌ Error syncing lures from ${source.name}:`, error);
    }
  }
}

async function getSourceId(source: { name: string; baseUrl: string }) {
  let [src] = await db.select().from(lureSources).where(eq(lureSources.name, source.name));
  if (!src) {
    [src] = await db.insert(lureSources).values({
      name: source.name,
      baseUrl: source.baseUrl,
      status: 'active'
    }).returning();
  }
  return src.id;
}

// Schedule sync every 12 hours
cron.schedule('0 */12 * * *', () => {
  console.log('\n⏰ Running scheduled lure sync...');
  syncAllLures();
});

// Manual run (for dev/testing)
if (process.env.NODE_ENV !== 'production') {
  syncAllLures();
}
