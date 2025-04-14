/**
 * URL helpers for creating and parsing SEO-friendly URLs
 */

/**
 * Converts a string into a URL-friendly slug
 * @param text The text to convert to a slug
 * @returns URL-friendly slug string
 */
export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')        // Replace spaces with -
    .replace(/&/g, '-and-')      // Replace & with 'and'
    .replace(/[^\w\-]+/g, '')    // Remove all non-word characters
    .replace(/\-\-+/g, '-');     // Replace multiple - with single -
}

/**
 * Creates a creek URL from a creek object
 * @param creek The creek object with name and ID
 * @returns A URL string in the format "/creek/[slugified-name]"
 */
export function createCreekUrl(creek: { id: number; name: string }): string {
  const slug = slugify(creek.name);
  // Store the creek ID in a data attribute within the HTML rather than in the URL
  return `/creek/${slug}`;
}

/**
 * Map to store the relationship between slugs and creek IDs
 * This is a simple solution to maintain the relationship for client-side lookups
 */
export const slugToIdMap = new Map<string, number>();

/**
 * Tracks a slug and its associated creek ID in the map
 * @param slug The creek slug
 * @param id The creek ID
 */
export function trackCreekSlug(slug: string, id: number): void {
  slugToIdMap.set(slug, id);
}

/**
 * Gets the creek ID for a given slug
 * @param slug The creek slug
 * @returns The creek ID if found, null otherwise
 */
export function getCreekIdFromSlug(slug?: string): number | null {
  // Handle undefined or empty slugs
  if (!slug) {
    return null;
  }
  
  // First check if we have an ID tracked for this slug
  if (slugToIdMap.has(slug)) {
    return slugToIdMap.get(slug) || null;
  }
  
  // For backward compatibility, check if the slug has an ID prefix
  const match = slug.match(/^(\d+)-(.+)$/);
  if (match) {
    const id = parseInt(match[1], 10);
    // Store this mapping for future lookups
    trackCreekSlug(match[2], id);
    return id;
  }
  
  return null;
}