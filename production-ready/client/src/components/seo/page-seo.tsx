import React from 'react';
import { Helmet, HelmetProvider } from 'react-helmet-async';
import { useQuery } from '@tanstack/react-query';

interface PageSEOProps {
  route: string;
}

export default function PageSEO({ route }: PageSEOProps) {
  const { data: seoSettings, isLoading, error } = useQuery({
    queryKey: ['/api/seo/by-route', route],
    queryFn: async () => {
      const response = await fetch(`/api/seo/by-route?route=${encodeURIComponent(route)}`);
      if (!response.ok) {
        // If we get a 404, that just means no custom SEO settings for this route
        if (response.status === 404) {
          return null;
        }
        throw new Error(`Failed to fetch SEO settings: ${response.statusText}`);
      }
      return await response.json();
    },
    // Return null when no settings exist (allow default title to be used)
    retry: (count, error: any) => {
      return count < 3 && error.message !== 'Not Found';
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
  
  // If loading or error, render nothing - the default HTML title will be used
  if (isLoading || error || !seoSettings) return null;
  
  return (
    <HelmetProvider>
      <Helmet>
        {seoSettings.title && <title>{seoSettings.title}</title>}
        {seoSettings.metaDescription && <meta name="description" content={seoSettings.metaDescription} />}
        {seoSettings.metaKeywords && <meta name="keywords" content={seoSettings.metaKeywords} />}
        
        {/* Open Graph tags */}
        {seoSettings.ogTitle && <meta property="og:title" content={seoSettings.ogTitle} />}
        {seoSettings.ogDescription && <meta property="og:description" content={seoSettings.ogDescription} />}
        {seoSettings.ogImage && <meta property="og:image" content={seoSettings.ogImage} />}
        
        {/* Twitter tags */}
        {seoSettings.twitterTitle && <meta name="twitter:title" content={seoSettings.twitterTitle} />}
        {seoSettings.twitterDescription && <meta name="twitter:description" content={seoSettings.twitterDescription} />}
        {seoSettings.twitterImage && <meta name="twitter:image" content={seoSettings.twitterImage} />}
        
        {/* Canonical URL */}
        {seoSettings.canonicalUrl && <link rel="canonical" href={seoSettings.canonicalUrl} />}
        
        {/* Structured data if present */}
        {seoSettings.structuredData && (
          <script type="application/ld+json">
            {JSON.stringify(seoSettings.structuredData)}
          </script>
        )}
      </Helmet>
    </HelmetProvider>
  );
}