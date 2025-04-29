import CreekDetailsNewPage from './creek-details-new';

/**
 * This file is now just a wrapper that imports from creek-details-new.tsx
 * to avoid the "Rendered fewer hooks than expected" error that was occurring.
 * We're using this approach so we don't have to update all the places that
 * import CreekDetailsPage.
 */
export default function CreekDetailsPage() {
  return <CreekDetailsNewPage />;
}