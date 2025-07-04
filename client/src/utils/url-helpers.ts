/**
 * Universal URL Helper System for OurCasts
 * Creates clean SEO-friendly URLs for creeks, creators, and lures
 */

// Create URL-safe slug from text
export function createSlug(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '') // Remove special chars except spaces and hyphens
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single
    .replace(/^-|-$/g, ''); // Remove leading/trailing hyphens
}

// Creek URL helpers
export function createCreekUrl(creek: any): string {
  // Check if creek has county information with state
  const state = creek.state || creek.county?.stateName || creek.county?.state || '';
  const name = creek.name || '';
  
  const nameSlug = createSlug(name);
  const stateSlug = createSlug(state);
  
  // Debug log to see what data we're getting (remove after verification)
  // console.log('Creating creek URL for:', { name, state, nameSlug, stateSlug });
  
  // Handle cases where state might be missing or empty
  if (!stateSlug || stateSlug === '') {
    // Fallback to legacy ID-based URL if state is missing
    return `/creek/${creek.id}`;
  }
  
  return `/creek/${stateSlug}/${nameSlug}`;
}

// Creator URL helpers  
export function createCreatorUrl(creator: any): string {
  const usernameSlug = createSlug(creator.username || '');
  return `/creator/${usernameSlug}`;
}

// Lure URL helpers
export function createLureUrl(lure: any): string {
  const speciesSlug = createSlug(lure.species_target || lure.speciesTarget || 'fishing');
  const makerSlug = createSlug(lure.brand || lure.maker || 'lure');
  const nameSlug = createSlug(lure.name || '');
  return `/lure/${speciesSlug}/${makerSlug}/${nameSlug}`;
}

// Generate lure URL with custom source priority
export function generateLureUrl(lure: any): string {
  // Check if lure has custom sources
  if (lure.customSources && lure.customSources.length > 0) {
    // Use the first custom source as primary
    const primarySource = lure.customSources[0];
    return primarySource.url;
  }
  
  // Fallback to buyUrl or generated URL
  if (lure.buyUrl) {
    return lure.buyUrl;
  }
  
  return createLureUrl(lure);
}

// Get best purchase link for a lure (prioritizes custom sources)
export function getBestPurchaseLink(lure: any): { url: string; source: string } {
  // Prioritize custom sources
  if (lure.customSources && lure.customSources.length > 0) {
    const customSource = lure.customSources[0];
    return {
      url: customSource.url,
      source: customSource.name
    };
  }
  
  // Fallback to buyUrl
  if (lure.buyUrl) {
    return {
      url: lure.buyUrl,
      source: 'Store'
    };
  }
  
  // Generate internal URL
  return {
    url: createLureUrl(lure),
    source: 'View Details'
  };
}

// Extract ID from various URL formats
export function extractLureIdFromUrl(url: string): string | null {
  // Handle /lure/species/maker/name format - ID would be in URL params or data
  // Handle /lures/123 format
  const idMatch = url.match(/\/lures\/(\d+)/);
  if (idMatch) return idMatch[1];
  
  // For SEO URLs, we'll need to lookup by slug components
  return null;
}

// Parse lure URL components
export function parseLureUrl(pathname: string): { species?: string; maker?: string; name?: string; id?: string } | null {
  // Match /lure/species/maker/name pattern
  const seoMatch = pathname.match(/^\/lure\/([^\/]+)\/([^\/]+)\/([^\/]+)\/?$/);
  if (seoMatch) {
    return {
      species: seoMatch[1],
      maker: seoMatch[2], 
      name: seoMatch[3]
    };
  }
  
  // Match /lures/123 pattern
  const idMatch = pathname.match(/^\/lures\/(\d+)\/?$/);
  if (idMatch) {
    return {
      id: idMatch[1]
    };
  }
  
  return null;
}

// Lookup lure by slug components (for API calls)
export function buildLureSearchQuery(components: { species?: string; maker?: string; name?: string }): string {
  const params = new URLSearchParams();
  if (components.species) params.set('species', components.species);
  if (components.maker) params.set('maker', components.maker);
  if (components.name) params.set('name', components.name);
  return params.toString();
}

// Export alias for backward compatibility
export const slugify = createSlug;

// Track creek slug for analytics (stub implementation)
export function trackCreekSlug(slug: string): void {
  // Analytics tracking would go here
  console.log('Creek slug tracked:', slug);
}

// Get creek ID from slug (stub implementation)
export function getCreekIdFromSlug(slug: string): string | null {
  // This would normally query the database
  // For now, return null to indicate not found
  return null;
}