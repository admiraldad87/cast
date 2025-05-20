import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import AdminLayout from '@/components/layouts/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import AdminPageLoader from '@/components/admin/AdminPageLoader';

// Sample data for fallback
const SAMPLE_SOURCES = [
  {
    id: 1,
    name: 'Bass Pro Shops',
    url: 'https://www.basspro.com',
    description: 'Premier outdoor retailer specializing in fishing gear and equipment',
    isActive: true,
    logoUrl: null,
    updatedAt: '2025-01-15T12:00:00Z'
  },
  {
    id: 2,
    name: 'Cabela\'s',
    url: 'https://www.cabelas.com',
    description: 'Outdoor recreation retailer with extensive fishing supplies',
    isActive: true,
    logoUrl: null,
    updatedAt: '2025-02-10T09:30:00Z'
  },
  {
    id: 3,
    name: 'Tackle Warehouse',
    url: 'https://www.tacklewarehouse.com',
    description: 'Specialized in premium fishing gear and tackle',
    isActive: true,
    logoUrl: null,
    updatedAt: '2025-03-05T14:15:00Z'
  }
];

// Type definition for merchandise sources
interface MerchandiseSource {
  id: number;
  name: string;
  url: string;
  description: string | null;
  isActive: boolean;
  logoUrl: string | null;
  updatedAt: string | null;
  createdAt?: string;
  apiKey?: string | null;
  apiEndpoint?: string | null;
  affiliation?: boolean;
  affiliateCode?: string | null;
  parseInstructions?: any;
  lastScrapedAt?: string | null;
  scrapingFrequencyHours?: number;
  createdBy?: number | null;
}

/**
 * MerchandiseSourceCard - Component for displaying a single merchandise source
 */
const MerchandiseSourceCard = ({ source }: { source: MerchandiseSource }) => (
  <Card>
    <CardHeader>
      <div className="flex justify-between">
        <div>
          <CardTitle>{source.name}</CardTitle>
          <CardDescription>
            <a 
              href={source.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center hover:underline text-sm"
            >
              {source.url.replace(/(^\w+:|^)\/\//, '').replace(/\/$/, '')}
              <ExternalLink className="ml-1 h-3 w-3" />
            </a>
          </CardDescription>
        </div>
        <div>
          {source.isActive === false && (
            <Badge variant="outline">Inactive</Badge>
          )}
        </div>
      </div>
    </CardHeader>
    <CardContent>
      {source.description && (
        <p className="text-sm text-muted-foreground mb-2">
          {source.description}
        </p>
      )}
    </CardContent>
  </Card>
);

/**
 * MerchandiseSourcesSimplePage - Main component for merchandise sources page
 * Uses the AdminPageLoader for consistent error/loading handling
 */
export default function MerchandiseSourcesSimplePage() {
  const [search, setSearch] = useState('');
  const { toast } = useToast();
  
  // Use React Query to fetch data with short timeout to avoid persistent loading
  const { data, isLoading, isError, error } = useQuery<MerchandiseSource[]>({
    queryKey: ['/api/admin/merchandise-sources'],
    retry: 1,
    staleTime: 30000,
    refetchOnWindowFocus: false
  });

  // Create fallback content to show when API errors
  const fallbackContent = (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {SAMPLE_SOURCES.map(source => (
        <MerchandiseSourceCard key={source.id} source={source} />
      ))}
      <div className="col-span-full">
        <p className="text-sm text-center text-muted-foreground mt-2">
          Showing sample data due to API error. Some functionality may be limited.
        </p>
      </div>
    </div>
  );

  // Filter sources by search term
  const filteredSources = (data || []).filter(source => 
    source.name?.toLowerCase().includes(search.toLowerCase()) ||
    source.url?.toLowerCase().includes(search.toLowerCase()) ||
    (source.description && source.description.toLowerCase().includes(search.toLowerCase()))
  );

  // Function to handle adding a new source
  const handleAddSource = () => {
    toast({
      title: 'Add Source',
      description: 'This feature would open a form to add a new merchandise source.',
    });
  };

  return (
    <AdminLayout>
      <Helmet>
        <title>Merchandise Sources (Simple) | Admin</title>
      </Helmet>
      
      <div className="container mx-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Merchandise Sources (Simple)</h1>
          <div className="flex gap-4">
            <Input
              placeholder="Search sources..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64"
            />
            <Button onClick={handleAddSource}>
              Add Source
            </Button>
          </div>
        </div>
        
        <AdminPageLoader
          isLoading={isLoading}
          isError={isError}
          error={error}
          loadingMessage="Loading merchandise sources..."
          errorTitle="Error loading merchandise sources"
          fallbackComponent={fallbackContent}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSources.length > 0 ? (
              filteredSources.map(source => (
                <MerchandiseSourceCard key={source.id} source={source} />
              ))
            ) : (
              <div className="col-span-3 py-10 text-center">
                <p className="text-muted-foreground">No sources found matching your search criteria.</p>
              </div>
            )}
          </div>
        </AdminPageLoader>
      </div>
    </AdminLayout>
  );
}