import React from 'react';

interface ResilientImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  /** Main source for the image */
  src: string;
  /** Alternative sources to try if the main one fails */
  fallbackSources?: string[];
  /** Placeholder URL (e.g. from placehold.co) to use if all sources fail */
  placeholderUrl: string;
  /** Alt text for the image (important for accessibility) */
  alt: string;
  /** Optional CSS class string */
  className?: string;
}

/**
 * A component that tries multiple image sources before falling back to a placeholder.
 * It will try the main src first, then each fallbackSource in order, and finally use the placeholder.
 */
export function ResilientImage({
  src,
  fallbackSources = [],
  placeholderUrl,
  alt,
  className,
  ...props
}: ResilientImageProps) {
  // Handle error by trying each fallback source in sequence
  const handleError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    const img = e.currentTarget;
    
    // Function to try the next path in sequence
    const tryNextPath = (index = 0) => {
      if (index < fallbackSources.length) {
        img.src = fallbackSources[index];
        img.onerror = () => tryNextPath(index + 1);
      } else {
        // If all fallback sources fail, use the placeholder
        img.src = placeholderUrl;
        img.onerror = null; // Remove the error handler to prevent infinite loops
      }
    };
    
    // Start trying fallback sources
    tryNextPath();
  };

  return (
    <img 
      src={src}
      alt={alt}
      className={className}
      onError={handleError}
      {...props}
    />
  );
}