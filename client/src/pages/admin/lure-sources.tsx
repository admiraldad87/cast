

export function AdminLureSourcesPage() {
  const { toast } = useToast();
  const helmetContext = {};
  const [search, setSearch] = useState('');
  const { sources, sourcesLoading, createSource, updateSource, deleteSource, triggerScraping, testSource } = useLureAdmin();

  // Filter sources based on search
  const filteredSources = sources?.filter(source =>
    source.name.toLowerCase().includes(search.toLowerCase()) ||
    (source.baseUrl && source.baseUrl.toLowerCase().includes(search.toLowerCase()))
  ) ?? [];

  const columns = [
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'baseUrl', header: 'Base URL' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }: any) => <Badge variant={row.original.status === 'active' ? 'default' : 'outline'}>{row.original.status}</Badge> },
    { accessorKey: 'lastSync', header: 'Last Sync', cell: ({ row }: any) => <span>{row.original.lastSync ? new Date(row.original.lastSync).toLocaleString() : '—'}</span> },
    { accessorKey: 'successRate', header: 'Success Rate', cell: ({ row }: any) => <span>{row.original.successRate ? `${row.original.successRate}%` : '—'}</span> },
    { accessorKey: 'actions', header: 'Actions', cell: ({ row }: any) => (
      <div className="flex gap-2">
        <Button onClick={() => triggerScraping(row.original.id)} size="sm">Sync</Button>
        <Button onClick={() => testSource(row.original.id)} size="sm" variant="outline">Test</Button>
        <Button onClick={() => updateSource(row.original.id, { status: row.original.status === 'active' ? 'inactive' : 'active' })} variant="outline" size="sm">{row.original.status === 'active' ? 'Deactivate' : 'Activate'}</Button>
        <Button onClick={() => deleteSource(row.original.id)} variant="destructive" size="sm">Delete</Button>
      </div>
    ) },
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
            <Button onClick={() => createSource({ name: '', baseUrl: '', status: 'active' })}>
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
