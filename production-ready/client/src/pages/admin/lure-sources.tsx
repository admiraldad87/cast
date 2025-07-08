
import { useState } from 'react';
import { HelmetProvider, Helmet } from 'react-helmet-async';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/ui/data-table';
import { useToast } from '@/hooks/use-toast';
import { useLureAdmin } from '@/hooks/use-lure-admin';
import AdminLayout from '@/components/layouts/AdminLayout';

export function AdminLureSourcesPage() {
  const { toast } = useToast();
  const helmetContext = {};
  const [search, setSearch] = useState('');
  const { sources, sourcesLoading, createSource, updateSource, deleteSource, triggerScraping } = useLureAdmin();

  // Filter sources based on search
  const filteredSources = sources?.filter(source => 
    source.name.toLowerCase().includes(search.toLowerCase()) ||
    source.url.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  const columns = [
    {
      accessorKey: 'name',
      header: 'Name',
    },
    {
      accessorKey: 'url',
      header: 'URL',
    },
    {
      accessorKey: 'isActive',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={row.original.isActive ? 'default' : 'outline'}>
          {row.original.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      accessorKey: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-2">
          <Button onClick={() => triggerScraping(row.original.id)} size="sm">
            Scrape
          </Button>
          <Button 
            onClick={() => updateSource(row.original.id, { isActive: !row.original.isActive })}
            variant="outline"
            size="sm"
          >
            {row.original.isActive ? 'Deactivate' : 'Activate'}
          </Button>
          <Button 
            onClick={() => deleteSource(row.original.id)}
            variant="destructive"
            size="sm"
          >
            Delete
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
            <title>Lure Sources - Admin Dashboard</title>
          </Helmet>
        </HelmetProvider>

        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <h1 className="text-2xl font-bold">Manage Lure Sources</h1>
          <div className="flex gap-2 w-full md:w-auto">
            <Input
              placeholder="Search sources..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-sm"
            />
            <Button onClick={() => createSource({ name: '', url: '', isActive: true })}>
              Add New Source
            </Button>
          </div>
        </div>

        <DataTable 
          columns={columns} 
          data={filteredSources}
          isLoading={sourcesLoading}
          noResultsMessage="No lure sources found"
        />
      </div>
    </AdminLayout>
  );
}

export default AdminLureSourcesPage;
