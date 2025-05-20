import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import AdminLayout from '@/components/layouts/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ExternalLink, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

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

// Simple type definition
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

// Main component with proper data fetching and error handling
export default function MerchandiseSourcesSimplePage() {
  const [search, setSearch] = useState('');
  const { toast } = useToast();
  
  // Use React Query to fetch data - with proper error handling
  const { data, isLoading, isError, error } = useQuery<MerchandiseSource[]>({
    queryKey: ['/api/admin/merchandise-sources'],
    retry: 1,
    staleTime: 30000
  });

  // Determine what sources to display based on query state
  const sources = data || SAMPLE_SOURCES;

  // Filter sources by search term
  const filteredSources = sources.filter(source => 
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
        
        {isError && (
          <Alert variant="destructive" className="mb-6">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Error loading merchandise sources</AlertTitle>
            <AlertDescription>
              {error instanceof Error ? error.message : "An unknown error occurred. Using sample data instead."}
            </AlertDescription>
          </Alert>
        )}
        
        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSources.length > 0 ? filteredSources.map(source => (
              <Card key={source.id}>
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
            )) : (
              <div className="col-span-3 py-10 text-center">
                <p className="text-muted-foreground">No sources found matching your search criteria.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}