import React, { useState, Suspense } from 'react';
import { Helmet } from 'react-helmet-async';
import AdminLayout from '@/components/layouts/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

// Simple type definition
interface MerchandiseSource {
  id: number;
  name: string;
  url: string;
  description: string | null;
  isActive: boolean;
  logoUrl: string | null;
  updatedAt: string | null;
}

// Separate component for the actual content to make it simpler
function MerchandiseSourcesContent() {
  const [search, setSearch] = useState('');
  const [sources, setSources] = useState<MerchandiseSource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const { toast } = useToast();
  
  // Use the standard method for data fetching which is working in other components
  React.useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const data = await apiRequest('/api/admin/merchandise-sources');
        console.log('Merchandise sources loaded:', data.length);
        setSources(data);
        setIsLoading(false);
      } catch (err) {
        console.error('Error loading merchandise sources:', err);
        setError(err instanceof Error ? err : new Error('Failed to load sources'));
        setIsLoading(false);
        toast({
          title: 'Error',
          description: 'Failed to load merchandise sources',
          variant: 'destructive'
        });
      }
    };
    
    fetchData();
  }, [toast]);

  // Filter sources by search term
  const filteredSources = sources.filter(source => 
    source.name.toLowerCase().includes(search.toLowerCase()) ||
    source.url.toLowerCase().includes(search.toLowerCase()) ||
    (source.description && source.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Merchandise Sources</h1>
        <div className="flex gap-4">
          <Input
            placeholder="Search sources..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64"
          />
          <Button>Add Source</Button>
        </div>
      </div>
      
      {isLoading ? (
        // Loading state - centered spinner
        <div className="flex items-center justify-center py-10">
          <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent"></div>
        </div>
      ) : error ? (
        <div className="bg-destructive/10 p-4 rounded-md text-destructive">
          {error.message || 'An error occurred'}
        </div>
      ) : sources.length === 0 ? (
        <div className="bg-muted/10 p-8 rounded-md text-center">
          <p>No merchandise sources found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSources.map(source => (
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
                    {!source.isActive && (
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
          ))}
        </div>
      )}
    </div>
  );
}

// Main component that wraps content with admin layout
export default function MerchandiseSourcesSimplePage() {
  return (
    <AdminLayout>
      <Helmet>
        <title>Merchandise Sources | Admin</title>
      </Helmet>
      <MerchandiseSourcesContent />
    </AdminLayout>
  );
}