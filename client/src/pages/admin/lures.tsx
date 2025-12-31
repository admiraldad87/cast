import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { HelmetProvider, Helmet } from 'react-helmet-async';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/ui/data-table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Trash2, Edit, Eye, MoreVertical, ChevronLeft, ChevronRight } from 'lucide-react';
import { useUser } from '@/hooks/use-user';
import LurePriceChart from '@/components/lures/LurePriceChart';

// Modern admin lures management: source, price, stock, actions
export function AdminLuresPage() {
        // --- Table State ---
        const [search, setSearch] = useState('');
        const [currentPage, setCurrentPage] = useState(1);
        const [pageSize] = useState(20);
        // Default sort: alphabetical by name
        const [sortBy, setSortBy] = useState('name');
        const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('ASC');

        // Table columns for DataTable
        const columns = [
          { header: 'ID', accessorKey: 'id' },
          { header: 'Name', accessorKey: 'name' },
          { header: 'Brand', accessorKey: 'brand',
            cell: ({ row }) => (
              row.original.brand === 'brandless' ? (
                <span style={{ color: '#888', fontStyle: 'italic' }}>brandless</span>
              ) : row.original.brand
            )
          },
          { header: 'Price', accessorKey: 'price' },
        ];

        // Fetch lures from backend API
        const { data, isLoading, error } = useQuery({
          queryKey: ['/api/admin/lures', search, sortBy, sortOrder, currentPage, pageSize],
          queryFn: async () => {
            const params = new URLSearchParams({
              search,
              sortBy,
              sortOrder,
              page: currentPage.toString(),
              limit: pageSize.toString(),
            });
            const res = await fetch(`/api/admin/lures?${params.toString()}`);
            if (!res.ok) throw new Error('Failed to fetch lures');
            return res.json();
          },
        });

        // Support both array and paginated object responses
        const lures = Array.isArray(data) ? data : data?.data || [];
        const pagination = data?.pagination || { total: lures.length, pages: 1 };

        // Filter lures by search (if backend doesn't support it)
        // const filteredLures = lures.filter(...)
        const filteredLures = lures;
        // Placeholder for helmetContext
        const helmetContext = {};
      const [activeTab, setActiveTab] = useState<'manage' | 'analytics'>('manage');
    // --- Analytics State ---
    // Placeholder: In production, fetch from API
    const [analytics, setAnalytics] = React.useState({
      topCheapest: [
        { id: 1, name: 'Sample Lure 1', price: 3.99 },
        { id: 2, name: 'Sample Lure 2', price: 4.49 },
        { id: 3, name: 'Sample Lure 3', price: 4.99 },
        { id: 4, name: 'Sample Lure 4', price: 5.25 },
        { id: 5, name: 'Sample Lure 5', price: 5.50 },
      ],
      trending: [
        { id: 1, name: 'Sample Lure 1', trend: '+12%' },
        { id: 2, name: 'Sample Lure 2', trend: '-8%' },
      ],
      priceHistory: {
        'Bass Pro Shops': [
          { date: '2025-11-01', price: 5.99 },
          { date: '2025-12-01', price: 4.99 },
        ],
        'Walmart': [
          { date: '2025-11-01', price: 6.49 },
          { date: '2025-12-01', price: 5.25 },
        ],
      },
    });
  const { toast } = useToast();
  const { user } = useUser();

  // Fetch scraper notifications
  const { data: notifications } = useQuery({
    queryKey: ['/api/admin/scraper-notifications'],
    queryFn: async () => {
      const res = await fetch('/api/admin/scraper-notifications');
      if (!res.ok) throw new Error('Failed to fetch notifications');
      return res.json();
    },
    refetchInterval: 30000, // Check every 30 seconds
  });

  // Show toasts for scraper failures
  React.useEffect(() => {
    if (notifications?.notifications) {
      notifications.notifications.forEach((notification: any) => {
        if (notification.type === 'error' || notification.type === 'warning') {
          toast({
            title: notification.title,
            description: notification.message,
            variant: notification.type === 'error' ? 'destructive' : 'default',
            duration: 10000, // Show for 10 seconds
          });
        }
      });
    }
  }, [notifications, toast]);
  return (
    <div className="space-y-6">
      {/* Subheader Tabs */}
      <div className="flex gap-4 border-b mb-4">
        <button
          className={`px-4 py-2 font-semibold border-b-2 transition-colors ${activeTab === 'manage' ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500 hover:text-blue-600'}`}
          onClick={() => setActiveTab('manage')}
        >
          Manage
        </button>
        <button
          className={`px-4 py-2 font-semibold border-b-2 transition-colors ${activeTab === 'analytics' ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500 hover:text-blue-600'}`}
          onClick={() => setActiveTab('analytics')}
        >
          Analytics
        </button>
      </div>
      {/* Panels: wrap in fragment to avoid adjacent JSX error */}
      {/* Analytics Panel (hidden unless selected) */}
      {activeTab === 'analytics' && (
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-xl font-bold mb-4">Lure Analytics</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Top 5 Cheapest Lures */}
            <div>
              <h3 className="font-semibold mb-2">Top 5 Cheapest Lures</h3>
              <ul className="space-y-1">
                {analytics.topCheapest.map(lure => (
                  <li key={lure.id} className="flex justify-between">
                    <span>{lure.name}</span>
                    <span className="font-mono">${lure.price.toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            </div>
            {/* Trending Prices */}
            <div>
              <h3 className="font-semibold mb-2">Trending Prices</h3>
              <ul className="space-y-1">
                {analytics.trending.map(lure => (
                  <li key={lure.id} className="flex justify-between">
                    <span>{lure.name}</span>
                    <span className={lure.trend.startsWith('+') ? 'text-green-600' : 'text-red-600'}>{lure.trend}</span>
                  </li>
                ))}
              </ul>
            </div>
            {/* Price Trends Chart */}
            <div>
              <h3 className="font-semibold mb-2">Price Trends</h3>
              <div className="h-64">
                <LurePriceChart historyData={analytics.priceHistory} />
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Manage Panel (hidden unless selected) */}
      {activeTab === 'manage' && (
        <div>
          <HelmetProvider context={helmetContext}>
            <Helmet>
              <title>Manage Lures - Admin Dashboard</title>
            </Helmet>
          </HelmetProvider>
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <h1 className="text-2xl font-bold">Manage Lures</h1>
            <div className="flex gap-2 w-full md:w-auto">
              <Input
                placeholder="Search lures..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="max-w-sm"
              />
              <Button onClick={() => window.location.href = '/admin/lures/new'}>
                Add New Lure
              </Button>
            </div>
          </div>
          <div className="flex gap-4 items-center mb-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Sort by:</span>
              <Select value={sortBy} onValueChange={(value) => {
                setSortBy(value);
                setCurrentPage(1);
              }}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="id">ID</SelectItem>
                  <SelectItem value="name">Name</SelectItem>
                  <SelectItem value="brand">Brand</SelectItem>
                  <SelectItem value="source">Source</SelectItem>
                  <SelectItem value="price">Price</SelectItem>
                  <SelectItem value="created_at">Created Date</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sortOrder} onValueChange={(value) => {
                setSortOrder(value as 'ASC' | 'DESC');
                setCurrentPage(1);
              }}>
                <SelectTrigger className="w-[100px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ASC">Ascending</SelectItem>
                  <SelectItem value="DESC">Descending</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="text-sm text-muted-foreground">
              Showing {((currentPage - 1) * pageSize) + 1}-{Math.min(currentPage * pageSize, pagination.total)} of {pagination.total} lures
            </div>
          </div>
          <DataTable
            columns={columns}
            data={filteredLures}
            isLoading={isLoading}
            noResultsMessage={error ? "Error loading lures. Please check your permissions." : "No lures found"}
          />
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <div className="text-sm text-muted-foreground">
                Page {currentPage} of {pagination.pages}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Previous
                </Button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                    const page = i + Math.max(1, currentPage - 2);
                    if (page > pagination.pages) return null;
                    return (
                      <Button
                        key={page}
                        variant={page === currentPage ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(page)}
                        className="w-8 h-8 p-0"
                      >
                        {page}
                      </Button>
                    );
                  })}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(pagination.pages, prev + 1))}
                  disabled={currentPage === pagination.pages}
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AdminLuresPage;