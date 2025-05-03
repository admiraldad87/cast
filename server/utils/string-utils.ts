/**
 * String utilities for shared helpers
 */

/**
 * Creates a URL-friendly slug from a string
 * @param input The string to slugify
 * @returns A URL-friendly slug
 */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove non-word characters
    .replace(/[\s_-]+/g, '-') // Replace spaces, underscores, and hyphens with a single hyphen
    .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
}

/**
 * Truncates a string to a specified length
 * @param input The string to truncate
 * @param maxLength Maximum length before truncation
 * @param suffix Suffix to add when truncated (default: "...")
 * @returns Truncated string
 */
export function truncate(input: string, maxLength: number, suffix: string = '...'): string {
  if (!input || input.length <= maxLength) return input;
  return input.substring(0, maxLength) + suffix;
}

/**
 * Capitalizes the first letter of each word in a string
 * @param input The string to capitalize
 * @returns String with first letter of each word capitalized
 */
export function capitalizeWords(input: string): string {
  if (!input) return '';
  return input.replace(/\b\w/g, char => char.toUpperCase());
}

/**
 * Removes HTML tags from a string
 * @param input The string with HTML to strip
 * @returns Plain text without HTML tags
 */
export function stripHtml(input: string): string {
  if (!input) return '';
  return input.replace(/<[^>]*>/g, '');
}

/**
 * Formats a number with proper thousands separators
 * @param num The number to format
 * @returns Formatted number string
 */
export function formatNumber(num: number): string {
  return new Intl.NumberFormat().format(num);
}

/**
 * Generates a random string of specified length
 * @param length Length of the random string
 * @returns Random string
 */
export function randomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}