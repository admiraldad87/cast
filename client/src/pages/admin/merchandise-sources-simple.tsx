import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import AdminLayout from '@/components/layouts/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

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
  const [sources, setSources] = useState<MerchandiseSource[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Load data once on component mount
  useEffect(() => {
    const fetchSources = async () => {
      try {
        const token = localStorage.getItem('auth_token');
        
        const response = await fetch('/api/admin/merchandise-sources', {
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
            'Content-Type': 'application/json'
          },
          credentials: 'include'
        });
        
        if (!response.ok) {
          throw new Error(`Failed to load sources (${response.status})`);
        }
        
        const data = await response.json();
        console.log('Merchandise sources loaded:', data.length);
        setSources(data);
      } catch (err) {
        console.error('Error loading sources:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
        toast({
          title: 'Error',
          description: 'Failed to load merchandise sources',
          variant: 'destructive'
        });
      }
    };
    
    fetchSources();
  }, [toast]);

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
        
        {error ? (
          <div className="bg-destructive/10 p-4 rounded-md text-destructive">
            {error}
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