// lure-mapping.ts
// Data transformation utilities for lure scraping and import
// Ensures scraped data matches the database schema

import { lureTypeEnum, waterTypeEnum, depthRangeEnum, seasonEnum } from './lure-schema.js';

// Type definitions for clarity
type LureTypeEnum = typeof lureTypeEnum.enumValues[number];
type WaterTypeEnum = typeof waterTypeEnum.enumValues[number];
type DepthRangeEnum = typeof depthRangeEnum.enumValues[number];
type SeasonEnum = typeof seasonEnum.enumValues[number];

/**
 * Maps category strings from scrapers to database enum values
 */
export const mapCategoryToType = (category: string): LureTypeEnum => {
  const categoryMap: Record<string, LureTypeEnum> = {
    // Crankbaits
    'crankbaits': 'crankbait',
    'crankbait': 'crankbait',
    'deep crankbaits': 'crankbait',
    'shallow crankbaits': 'crankbait',
    'squarebill crankbaits': 'crankbait',

    // Topwater
    'topwater': 'topwater',
    'topwater lures': 'topwater',
    'poppers': 'topwater',
    'walkers': 'topwater',
    'buzzbaits': 'buzzbait',
    'buzzbaits': 'buzzbait',
    'frogs': 'frog',
    'frog': 'frog',

    // Spinnerbaits
    'spinnerbaits': 'spinnerbait',
    'spinnerbait': 'spinnerbait',
    'willowleaf': 'spinnerbait',
    'colorado': 'spinnerbait',

    // Soft Plastics
    'soft plastic worms': 'worm',
    'worms': 'worm',
    'creature baits': 'creature',
    'creature': 'creature',
    'soft plastics': 'soft_plastic',
    'soft plastic': 'soft_plastic',
    'grubs': 'grub',
    'grub': 'grub',
    'tubes': 'tube',
    'tube': 'tube',
    'flukes': 'soft_plastic',

    // Jigs
    'jigs': 'jig',
    'football jigs': 'jig',
    'swim jigs': 'jig',
    'finesse jigs': 'jig',

    // Spoons
    'spoons': 'spoon',
    'casting spoons': 'spoon',
    'flutter spoons': 'spoon',
    'jigging spoons': 'spoon',

    // Inline Spinners
    'inline spinners': 'inline_spinner',
    'spinners': 'inline_spinner',
    'rooster tails': 'inline_spinner',

    // Jerkbaits
    'jerkbaits': 'jerkbait',
    'jerkbait': 'jerkbait',

    // Swimbaits
    'swimbaits': 'swimbait',
    'swimbait': 'swimbait',

    // Specialty
    'paddle tails': 'soft_plastic',
    'minnow baits': 'soft_plastic',
    'stickbaits': 'soft_plastic'
  };

  // Try exact match first, then case-insensitive
  const normalizedCategory = category.toLowerCase().trim();
  return categoryMap[normalizedCategory] || 'other';
};

/**
 * Maps species strings to target species arrays
 */
export const mapSpeciesToTarget = (species: string): string[] => {
  const speciesMap: Record<string, string[]> = {
    'bass': ['Largemouth Bass', 'Smallmouth Bass'],
    'largemouth bass': ['Largemouth Bass'],
    'smallmouth bass': ['Smallmouth Bass'],
    'trout': ['Rainbow Trout', 'Brown Trout', 'Brook Trout'],
    'rainbow trout': ['Rainbow Trout'],
    'brown trout': ['Brown Trout'],
    'brook trout': ['Brook Trout'],
    'walleye': ['Walleye', 'Sauger'],
    'sauger': ['Sauger'],
    'catfish': ['Channel Catfish', 'Blue Catfish', 'Flathead Catfish'],
    'panfish': ['Bluegill', 'Crappie', 'Perch'],
    'bluegill': ['Bluegill'],
    'crappie': ['Crappie', 'Black Crappie', 'White Crappie'],
    'perch': ['Yellow Perch'],
    'pike': ['Northern Pike', 'Muskellunge'],
    'muskie': ['Muskellunge'],
    'salmon': ['Chinook Salmon', 'Coho Salmon', 'Sockeye Salmon'],
    'steelhead': ['Steelhead Trout']
  };

  const normalizedSpecies = species.toLowerCase().trim();
  return speciesMap[normalizedSpecies] || ['General Fish'];
};

/**
 * Infers water type based on lure type
 */
export const inferWaterType = (type: LureTypeEnum): WaterTypeEnum[] => {
  // Most fishing lures are designed for freshwater
  // Some can work in both freshwater and saltwater
  const freshwaterTypes: LureTypeEnum[] = [
    'crankbait', 'topwater', 'spinnerbait', 'jig', 'worm',
    'creature', 'soft_plastic', 'spoon', 'inline_spinner',
    'jerkbait', 'swimbait', 'buzzbait', 'frog', 'grub', 'tube'
  ];

  if (freshwaterTypes.includes(type)) {
    return ['freshwater'];
  }

  return ['freshwater']; // Default to freshwater
};

/**
 * Infers depth range based on lure type
 */
export const inferDepthRange = (type: LureTypeEnum): DepthRangeEnum[] => {
  const depthMap: Record<LureTypeEnum, DepthRangeEnum[]> = {
    'topwater': ['surface'],
    'buzzbait': ['surface'],
    'frog': ['surface'],
    'crankbait': ['shallow', 'medium'],
    'spinnerbait': ['shallow', 'medium'],
    'jig': ['shallow', 'medium', 'deep'],
    'worm': ['shallow', 'medium'],
    'creature': ['shallow', 'medium'],
    'soft_plastic': ['shallow', 'medium', 'deep'],
    'spoon': ['medium', 'deep'],
    'inline_spinner': ['shallow', 'medium'],
    'jerkbait': ['medium'],
    'swimbait': ['medium', 'deep'],
    'grub': ['shallow', 'medium'],
    'tube': ['shallow', 'medium'],
    'other': ['all_depths']
  };

  return depthMap[type] || ['all_depths'];
};

/**
 * Infers best seasons based on target species
 */
export const inferBestSeasons = (species: string[]): SeasonEnum[] => {
  // Analyze species to determine best seasons
  const hasWarmWaterSpecies = species.some(s =>
    s.toLowerCase().includes('bass') ||
    s.toLowerCase().includes('crappie') ||
    s.toLowerCase().includes('bluegill')
  );

  const hasCoolWaterSpecies = species.some(s =>
    s.toLowerCase().includes('trout') ||
    s.toLowerCase().includes('walleye') ||
    s.toLowerCase().includes('salmon')
  );

  const hasCatfish = species.some(s =>
    s.toLowerCase().includes('catfish')
  );

  if (hasWarmWaterSpecies && !hasCoolWaterSpecies) {
    return ['spring', 'summer', 'fall'];
  }

  if (hasCoolWaterSpecies && !hasWarmWaterSpecies) {
    return ['spring', 'fall', 'winter'];
  }

  if (hasCatfish) {
    return ['spring', 'summer', 'fall', 'winter'];
  }

  // Default for mixed or unknown species
  return ['spring', 'summer', 'fall'];
};

/**
 * Extracts brand from product name using common patterns
 */
export const extractBrand = (name: string): string | null => {
  // Common brand patterns in product names
  const brandPatterns = [
    /^([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/,  // Title case at start
    /\b(Bass Pro Shops|BPS)\b/i,
    /\b(Cabela's|Cabelas)\b/i,
    /\b(Walmart)\b/i,
    /\b(Rapala|Strike King|Berkley|Zoom|YUM|Booyah|Spro)\b/i,
    /\b(Lucky Craft|Megabass|Jackall|Deps|DUO|Yo-Zuri)\b/i,
    /\b(Smithwick|Mann's|Rebel|Heddon|Arbogast|Mepps)\b/i,
    /\b(Panther Martin|Blue Fox|Thomas|Kastmaster|Johnson)\b/i,
    /\b(Northland|Lindy|VMC|Gamakatsu|Owner|Mustad)\b/i
  ];

  for (const pattern of brandPatterns) {
    const match = name.match(pattern);
    if (match && match[1]) {
      return match[1].trim();
    }
  }

  return null;
};

/**
 * Generates external ID from scraped data
 */
export const generateExternalId = (scrapedLure: any): string => {
  // Create a unique ID based on brand, model, and source
  const components = [
    scrapedLure.brand || 'unknown',
    scrapedLure.model || scrapedLure.name?.substring(0, 20) || 'unknown',
    scrapedLure.source || 'unknown'
  ];

  return components
    .map(c => c.toLowerCase().replace(/[^a-z0-9]/g, ''))
    .join('_')
    .substring(0, 50);
};

/**
 * Validates and normalizes scraped lure data
 */
export const normalizeScrapedLure = (scrapedLure: any) => {
  return {
    name: scrapedLure.name?.trim() || 'Unknown Lure',
    brand: extractBrand(scrapedLure.name) || scrapedLure.brand || null,
    model: scrapedLure.model || null,
    type: mapCategoryToType(scrapedLure.category || ''),
    description: scrapedLure.description?.trim() || `${scrapedLure.name || 'Unknown'} lure`,
    imageUrl: scrapedLure.imageUrl || null,
    weight: scrapedLure.weight ? parseFloat(scrapedLure.weight) : null,
    length: scrapedLure.length ? parseFloat(scrapedLure.length) : null,
    colors: scrapedLure.color ? [scrapedLure.color] : [],
    waterType: inferWaterType(mapCategoryToType(scrapedLure.category || '')),
    depthRange: inferDepthRange(mapCategoryToType(scrapedLure.category || '')),
    bestSeasons: inferBestSeasons(mapSpeciesToTarget(scrapedLure.speciesTarget || 'bass')),
    targetSpecies: mapSpeciesToTarget(scrapedLure.speciesTarget || 'bass'),
    sourceUrl: scrapedLure.productUrl || scrapedLure.sourceUrl || null,
    externalId: generateExternalId(scrapedLure),
    price: typeof scrapedLure.price === 'number' ? scrapedLure.price : parseFloat(scrapedLure.price) || 0,
    inStock: scrapedLure.inStock !== false
  };
};