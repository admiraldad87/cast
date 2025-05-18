import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import AdminLayout from '@/components/layouts/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// Mock data to avoid loading issues completely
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
  },
  {
    id: 4,
    name: 'Academy Sports',
    url: 'https://www.academy.com',
    description: 'Sports and outdoor retailer with fishing department',
    isActive: true,
    logoUrl: null,
    updatedAt: '2025-01-20T11:45:00Z'
  },
  {
    id: 5,
    name: 'Dick\'s Sporting Goods',
    url: 'https://www.dickssportinggoods.com',
    description: 'Major sporting goods retailer with fishing equipment',
    isActive: false,
    logoUrl: null,
    updatedAt: '2025-02-28T16:20:00Z'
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
}

// Main component - completely self contained to avoid any loading issues
export default function MerchandiseSourcesSimplePage() {
  const [search, setSearch] = useState('');
  const { toast } = useToast();
  
  // Use sample data to avoid loading issues entirely
  const sources = SAMPLE_SOURCES;

  // Filter sources by search term
  const filteredSources = sources.filter(source => 
    source.name.toLowerCase().includes(search.toLowerCase()) ||
    source.url.toLowerCase().includes(search.toLowerCase()) ||
    (source.description && source.description.toLowerCase().includes(search.toLowerCase()))
  );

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
            <Button 
              onClick={() => {
                toast({
                  title: 'Action Triggered',
                  description: 'The Add Source button was clicked',
                });
              }}
            >
              Add Source
            </Button>
          </div>
        </div>
        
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
      </div>
    </AdminLayout>
  );
}