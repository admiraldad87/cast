import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import AdminLayout from '@/components/layouts/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQuery } from '@tanstack/react-query';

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

export default function MerchandiseSourcesSimplePage() {
  const { toast } = useToast();
  const [search, setSearch] = useState('');

  // Use React Query to fetch data - this properly handles loading states
  const { data: sources = [], isLoading, error } = useQuery<MerchandiseSource[]>({
    queryKey: ['/api/admin/merchandise-sources'],
    queryFn: async () => {
      const response = await fetch('/api/admin/merchandise-sources', {
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });
      
      if (!response.ok) {
        throw new Error(`Failed to load sources (${response.status})`);
      }
      
      const data = await response.json();
      console.log('Merchandise sources loaded:', data.length);
      return data;
    }
  });

  // Filter sources by search term
  const filteredSources = sources.filter(source => 
    source.name.toLowerCase().includes(search.toLowerCase()) ||
    source.url.toLowerCase().includes(search.toLowerCase()) ||
    (source.description && source.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <AdminLayout>
      <Helmet>
        <title>Merchandise Sources | Admin</title>
      </Helmet>
      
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
          // Loading state - similar to working SEO manager page
          <div className="flex items-center justify-center py-10">
            <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent"></div>
          </div>
        ) : error ? (
          <div className="bg-destructive/10 p-4 rounded-md text-destructive">
            {error instanceof Error ? error.message : 'An error occurred'}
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
    </AdminLayout>
  );
}