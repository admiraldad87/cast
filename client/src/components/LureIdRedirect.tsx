import { useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';

export default function LureIdRedirect() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();

  // Fetch lure data to get slug for redirect
  const { data: lure, isLoading, error } = useQuery({
    queryKey: ['lure-redirect', id],
    queryFn: async () => {
      const response = await fetch(`/api/lures/${id}`);
      if (!response.ok) {
        throw new Error('Lure not found');
      }
      return response.json();
    },
    enabled: !!id
  });

  useEffect(() => {
    if (lure && lure.slug) {
      // Generate SEO-friendly URL from slug
      // Slug format: brand-name-model-xxx
      const slug = lure.slug;
      
      // Extract components from slug for SEO URL
      const parts = slug.split('-');
      if (parts.length >= 3) {
        // Try to determine if it's a species/maker/name pattern
        const brand = lure.brand || lure.manufacturer || parts[0];
        const species = lure.target_species || 'bass'; // Default to bass
        
        // Build SEO URL: /lure/species/maker/name
        // Use the actual slug as the name component
        const seoUrl = `/lure/${species.toLowerCase()}/${brand.toLowerCase().replace(/\s+/g, '-')}/${slug}`;
        
        console.log(`🔀 Redirecting /lures/${id} to ${seoUrl}`);
        setLocation(seoUrl);
      } else {
        // Fallback to simple brand/name pattern
        const brand = lure.brand || lure.manufacturer || 'unknown';
        const name = lure.name?.toLowerCase().replace(/\s+/g, '-') || slug;
        const fallbackUrl = `/lure/${brand.toLowerCase().replace(/\s+/g, '-')}/${name}`;
        
        console.log(`🔀 Redirecting /lures/${id} to ${fallbackUrl} (fallback)`);
        setLocation(fallbackUrl);
      }
    }
  }, [lure, setLocation, id]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
        <span className="ml-3 text-muted-foreground">Redirecting to lure page...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-destructive mb-2">Lure Not Found</h1>
          <p className="text-muted-foreground">The lure with ID {id} could not be found.</p>
        </div>
      </div>
    );
  }

  // While redirecting
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      <span className="ml-3 text-muted-foreground">Redirecting...</span>
    </div>
  );
}