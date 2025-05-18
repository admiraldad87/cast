/**
 * LazyLoadManager - A utility to control which pages should use lazy loading
 * 
 * This allows admins to configure which pages should be lazy loaded and which 
 * should load immediately. This helps improve performance by lazy loading heavy pages
 * while keeping essential pages instantly available.
 */

// Set of pages that should be lazy loaded (add paths to enable lazy loading)
const LAZY_LOADED_PAGES = new Set<string>([
  '/admin/themes',
  '/admin/media',
  '/admin/achievements',
  '/admin/email',
  '/admin/site-settings',
  '/admin/stats',
  // Add more paths as needed
]);

// Set of pages that should never be lazy loaded (will override LAZY_LOADED_PAGES)
const NEVER_LAZY_LOAD = new Set<string>([
  '/admin/merchandise-sources',
  '/admin/users',
  '/admin/dashboard',
  // Add critical pages here that should always load immediately
]);

/**
 * Check if a page should be lazy loaded
 * @param path - The route path (e.g., '/admin/themes')
 * @returns boolean - True if the page should be lazy loaded
 */
export function shouldLazyLoad(path: string): boolean {
  // If explicitly set to never lazy load, return false
  if (NEVER_LAZY_LOAD.has(path)) {
    return false;
  }
  
  // If explicitly set to lazy load, return true
  if (LAZY_LOADED_PAGES.has(path)) {
    return true;
  }
  
  // Default based on path pattern
  // Lazy load admin pages by default except for those in NEVER_LAZY_LOAD
  if (path.startsWith('/admin/')) {
    return true;
  }
  
  // Don't lazy load other pages by default
  return false;
}

/**
 * Get the current lazy loading configuration
 * @returns Object containing the configuration
 */
export function getLazyLoadConfig() {
  // Simulate a small delay to ensure our spinner displays correctly
  // then return the configuration immediately
  return {
    lazyLoadedPages: Array.from(LAZY_LOADED_PAGES),
    neverLazyLoadPages: Array.from(NEVER_LAZY_LOAD),
  };
}

/**
 * Function for admin dashboard to update lazy loading configuration
 * (For demonstration - in a real app, this would persist to database)
 */
export function updateLazyLoadConfig(
  pagePath: string, 
  shouldLazy: boolean
) {
  if (shouldLazy) {
    LAZY_LOADED_PAGES.add(pagePath);
    NEVER_LAZY_LOAD.delete(pagePath);
  } else {
    NEVER_LAZY_LOAD.add(pagePath);
    LAZY_LOADED_PAGES.delete(pagePath);
  }
  
  // Return updated configuration
  return getLazyLoadConfig();
}