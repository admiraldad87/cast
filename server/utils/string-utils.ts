/**
 * String Utility Functions
 * 
 * Helper functions for string manipulation, normalization, and formatting.
 */

/**
 * Convert a string to a URL-friendly slug
 * - Removes special characters and replaces spaces with hyphens
 * - Used for creator usernames and URL paths
 * 
 * @param {string} text - The string to convert to a slug
 * @returns {string} A URL-friendly slug
 */
export function toSlug(text: string): string {
  // Handle null/undefined cases
  if (!text) return '';
  
  return text
    .toString()                           // Convert to string
    .normalize('NFD')                     // Normalize to decomposed form
    .replace(/[\u0300-\u036f]/g, '')      // Remove diacritics (accents, etc.)
    .toLowerCase()                        // Convert to lowercase
    .trim()                               // Remove leading/trailing whitespace
    .replace(/\s+/g, '-')                 // Replace spaces with hyphens
    .replace(/[^\w-]+/g, '')              // Remove all non-word chars
    .replace(/--+/g, '-')                 // Replace multiple hyphens with single
    .replace(/^-+/, '')                   // Remove leading hyphens
    .replace(/-+$/, '');                  // Remove trailing hyphens
}

/**
 * Convert a string to a valid username
 * - Removes special characters and spaces
 * - Used for generating usernames from names
 * 
 * @param {string} text - The string to convert to a username
 * @returns {string} A valid username
 */
export function toUsername(text: string): string {
  // Handle null/undefined cases
  if (!text) return '';
  
  return text
    .toString()                           // Convert to string
    .normalize('NFD')                     // Normalize to decomposed form
    .replace(/[\u0300-\u036f]/g, '')      // Remove diacritics (accents, etc.)
    .toLowerCase()                        // Convert to lowercase
    .trim()                               // Remove leading/trailing whitespace
    .replace(/\s+/g, '')                  // Remove spaces
    .replace(/[^\w]+/g, '')               // Remove all non-word chars
    .slice(0, 30);                        // Limit to 30 chars
}

/**
 * Format a YouTube username from a URL or string
 * - Handles various YouTube URL formats and extracts the username/channel
 * - Used for creator profile formatting
 * 
 * @param {string} input - The YouTube URL or username
 * @returns {string} A formatted YouTube username
 */
export function formatYouTubeUsername(input: string): string {
  if (!input) return '';
  
  // Handle @username format
  if (input.includes('@')) {
    const atUsername = input.match(/@([a-zA-Z0-9_-]+)/);
    if (atUsername && atUsername[1]) {
      return `@${atUsername[1]}`;
    }
  }
  
  // Handle youtube.com/channel/ID format
  if (input.includes('youtube.com/channel/')) {
    return input.split('youtube.com/channel/')[1]?.split(/[/?#]/)[0] || '';
  }
  
  // Handle youtube.com/c/name format
  if (input.includes('youtube.com/c/')) {
    return `@${input.split('youtube.com/c/')[1]?.split(/[/?#]/)[0] || ''}`;
  }
  
  // Handle youtube.com/user/name format
  if (input.includes('youtube.com/user/')) {
    return `@${input.split('youtube.com/user/')[1]?.split(/[/?#]/)[0] || ''}`;
  }
  
  // If we get here and there's no slash, it might be just a channel ID
  if (!input.includes('/')) {
    return input;
  }
  
  // Default fallback - return as is
  return input;
}

/**
 * Truncate text to a specific length and add ellipsis if needed
 * 
 * @param {string} text - The text to truncate
 * @param {number} maxLength - The maximum length
 * @returns {string} The truncated text
 */
export function truncateText(text: string, maxLength: number): string {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  
  return text.slice(0, maxLength) + '...';
}

/**
 * Extract the first YouTube video ID from a text string
 * - Handles various YouTube URL formats
 * - Used for video embedding and previews
 * 
 * @param {string} text - The text containing YouTube URLs
 * @returns {string|null} The YouTube video ID or null if not found
 */
export function extractYouTubeVideoId(text: string): string | null {
  if (!text) return null;
  
  // Match standard YouTube URLs (youtube.com/watch?v=ID)
  const standardMatch = text.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (standardMatch && standardMatch[1]) {
    return standardMatch[1];
  }
  
  // Match YouTube Shorts URLs (youtube.com/shorts/ID)
  const shortsMatch = text.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/);
  if (shortsMatch && shortsMatch[1]) {
    return shortsMatch[1];
  }
  
  // Match embedded YouTube URLs (youtube.com/embed/ID)
  const embedMatch = text.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/);
  if (embedMatch && embedMatch[1]) {
    return embedMatch[1];
  }
  
  return null;
}