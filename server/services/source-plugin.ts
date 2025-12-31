// SourcePlugin interface for modular lure source scrapers
export interface SourcePlugin {
  /**
   * The unique name of the source (e.g., 'Bass Pro Shops', 'Cabela\'s', 'Walmart')
   */
  readonly name: string;

  /**
   * The base URL for the source (e.g., https://www.basspro.com)
   */
  readonly baseUrl: string;

  /**
   * Scrape or fetch all lures from this source.
   * Returns an array of ScrapedLure objects.
   */
  scrapeLures(): Promise<ScrapedLure[]>;

  /**
   * Scrape or fetch price/stock for a specific lure by product URL or ID.
   * Returns a ScrapedLure or null if not found.
   */
  scrapeLureByUrl(productUrl: string): Promise<ScrapedLure | null>;
}

// Standardized structure for scraped lures
export interface ScrapedLure {
  name: string;
  brand: string;
  model: string;
  price: number;
  description: string;
  imageUrl: string;
  productUrl: string;
  category: string;
  speciesTarget: string;
  inStock: boolean;
  weight?: number;
  length?: number;
  color?: string;
  // Add more fields as needed for variants, etc.
}
