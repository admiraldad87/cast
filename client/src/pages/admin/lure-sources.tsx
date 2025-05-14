import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { HelmetProvider, Helmet } from 'react-helmet-async';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/ui/data-table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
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
      cell: ({ row }: any) => (
        <Badge variant={row.original.isActive ? 'default' : 'outline'}>
          {row.original.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      accessorKey: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Open menu</span>
              <span className="text-lg">⋮</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => triggerScraping(row.original.id)}>
              Trigger Scraping
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => updateSource(row.original.id, { isActive: !row.original.isActive })}>
              {row.original.isActive ? 'Deactivate' : 'Activate'}
            </DropdownMenuItem>
            <DropdownMenuItem className="text-red-600" onClick={() => deleteSource(row.original.id)}>
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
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