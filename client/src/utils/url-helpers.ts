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
 * @returns A URL string in the format "/creek/[id]-[slugified-name]"
 */
export function createCreekUrl(creek: { id: number; name: string }): string {
  const slug = slugify(creek.name);
  return `/creek/${creek.id}-${slug}`;
}

/**
 * Extracts creek ID from a slug URL
 * @param slug URL slug in format "123-creek-name-here"
 * @returns The extracted creek ID
 */
export function getCreekIdFromSlug(slug: string): number | null {
  const match = slug.match(/^(\d+)-/);
  if (!match) return null;
  return parseInt(match[1], 10);
}