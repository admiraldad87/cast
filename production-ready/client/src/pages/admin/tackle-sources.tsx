// This comment ensures the JSX runtime is properly imported
import { useState } from 'react';
import { HelmetProvider, Helmet } from 'react-helmet-async';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/ui/data-table';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import AdminLayout from '@/components/layouts/AdminLayout';
import { useTackleSources } from '@/hooks/use-tackle-sources';

interface TackleSource {
  id: number;
  name: string;
  url: string;
  logoUrl?: string;
  description?: string;
  isActive: boolean;
  apiKey?: string;
  apiEndpoint?: string;
  affiliation?: boolean;
  affiliateCode?: string;
  parseInstructions?: Record<string, any>;
  lastScrapedAt?: string;
  scrapingFrequencyHours?: number;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: number;
}

export default function AdminTackleSourcesPage() {
  const { toast } = useToast();
  const helmetContext = {};
  const [search, setSearch] = useState('');
  const { 
    sources, 
    sourcesLoading, 
    createSource, 
    updateSource, 
    deleteSource, 
    triggerScraping 
  } = useTackleSources();

  // Filter sources based on search
  const filteredSources = sources?.filter((source: TackleSource) => 
    source.name.toLowerCase().includes(search.toLowerCase()) ||
    source.url.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  // Define columns for DataTable
  const columns = [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }: { row: { original: TackleSource } }) => (
        <div className="font-medium">{row.original.name}</div>
      ),
    },
    {
      accessorKey: "url",
      header: "URL",
      cell: ({ row }: { row: { original: TackleSource } }) => (
        <a 
          href={row.original.url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-blue-500 hover:underline"
        >
          {row.original.url}
        </a>
      ),
    },
    {
      accessorKey: "isActive",
      header: "Status",
      cell: ({ row }: { row: { original: TackleSource } }) => (
        <Badge variant={row.original.isActive ? "default" : "destructive"}>
          {row.original.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }: { row: { original: TackleSource } }) => (
        <div className="flex space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const updatedSource = { ...row.original, isActive: !row.original.isActive };
              updateSource(row.original.id, updatedSource);
            }}
          >
            {row.original.isActive ? "Deactivate" : "Activate"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => deleteSource(row.original.id)}
          >
            Delete
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              triggerScraping(row.original.id);
              toast({
                title: "Scraping initiated",
                description: `Started scraping from ${row.original.name}`,
              });
            }}
          >
            Scrape Now
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6 p-6">
        <HelmetProvider context={helmetContext}>
          <Helmet>
            <title>Tackle Sources - Admin Dashboard</title>
          </Helmet>
        </HelmetProvider>

        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <h1 className="text-2xl font-bold">Manage Tackle Sources</h1>
          <div className="flex gap-2 w-full md:w-auto">
            <Input
              placeholder="Search sources..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-sm"
            />
            <Button 
              onClick={() => createSource({ 
                name: 'New Tackle Source', 
                url: 'https://', 
                isActive: true 
              })}
            >
              Add New Source
            </Button>
          </div>
        </div>

        <DataTable 
          columns={columns} 
          data={filteredSources}
          isLoading={sourcesLoading}
          noResultsMessage="No tackle sources found"
        />
      </div>
    </AdminLayout>
  );
}