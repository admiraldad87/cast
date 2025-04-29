import CreekDetailsNewPage from './creek-details-new';

/**
 * This file is now just a wrapper that imports from creek-details-new.tsx
 * to avoid the "Rendered fewer hooks than expected" error that was occurring.
 * We're using this approach so we don't have to update all the places that
 * import CreekDetailsPage.
 * 
 * The key to fixing the "Rendered fewer hooks" error is to ensure this component
 * doesn't conditionally render the child component or have any hooks of its own.
 */
export default function CreekDetailsPage() {
  // Simply render the new implementation with no conditions
  // to ensure hooks are always called in the same order
  return <CreekDetailsNewPage />;
}