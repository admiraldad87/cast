import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { HelmetProvider, Helmet } from 'react-helmet-async';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/ui/data-table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { StarRating } from '@/components/ui/star-rating';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/query-client';
import { Trash2, Edit, Eye, MoreVertical, ChevronLeft, ChevronRight, ArrowUpDown } from 'lucide-react';
import { logout, fetchWithAuth, getStoredToken } from '@/lib/jwt-auth';
import { useUser } from '@/hooks/use-user';
export function AdminLuresPage() {
  const { toast } = useToast();
  const { user } = useUser();
  const helmetContext = {};

  // Debug user status
  React.useEffect(() => {
    console.log('🔍 Current user in admin page:', user);
    console.log('🔍 User admin status:', user?.isAdmin);
    console.log('🔍 User ID:', user?.id);
  }, [user]);
  const [search, setSearch] = useState('');
  const [deletingIds, setDeletingIds] = useState<Set<number>>(new Set());

  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState('id');
  const [sortOrder, setSortOrder] = useState('ASC');
  const pageSize = 25;

  // Fetch lures with pagination and sorting
  const { data: response, isLoading, error } = useQuery({
    queryKey: ['/api/admin/lures', currentPage, search, sortBy, sortOrder],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: pageSize.toString(),
        ...(search && { search }),
        sortBy,
        sortOrder
      });
      
      console.log('🔍 Making admin lures request to:', `/api/admin/lures?${params}`);
      
      try {
        // Import the apiRequest function to use proper authentication
        const { apiRequest } = await import('@/lib/query-client');
        const result = await apiRequest(`/api/admin/lures?${params}`);
        
        console.log('🔍 Admin lures response received:', result);
        return result;
      } catch (error) {
        console.error('🚨 Admin lures error:', error);
        throw error;
      }
    },
    retry: false,
  });

  // Handle response structure
  const lureData = response?.data || [];
  const pagination = response?.pagination || { page: 1, pages: 1, total: 0 };

  // Log error if needed but keep app running
  if (error) {
    console.error('Error fetching lures:', error);
  }

  // Filter out deleted lures (search is handled server-side now)
  const filteredLures = lureData.filter((lure: any) => !deletingIds.has(lure.id));

  // Generate proper lure URL based on available data
  const generateLureUrl = (lure: any) => {
    // Try to construct SEO-friendly URL first
    if (lure.brand && lure.name) {
      const brand = lure.brand.toLowerCase().replace(/[^a-z0-9]/g, '-');
      const name = lure.name.toLowerCase().replace(/[^a-z0-9]/g, '-');
      return `/lure/${brand}/${name}`;
    }
    // Fallback to simple ID-based URL
    return `/lures/${lure.id}`;
  };

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'ASC' ? 'DESC' : 'ASC');
    } else {
      setSortBy(column);
      setSortOrder('ASC');
    }
    setCurrentPage(1); // Reset to first page when sorting
  };

  const handleDeleteLure = async (id: number) => {
    // Immediately hide the row
    setDeletingIds(prev => new Set(prev).add(id));

    try {
      const response = await fetchWithAuth(`/api/admin/lures/${id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        // If delete failed, show the row again
        setDeletingIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(id);
          return newSet;
        });
        throw new Error(`Failed to delete lure: ${response.statusText} - ${errorText}`);
      }

      // Success - refresh the data to get updated list
      queryClient.invalidateQueries({ queryKey: ['/api/admin/lures'] });

      toast({
        title: 'Success',
        description: 'Lure deleted successfully',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to delete lure',
        variant: 'destructive',
      });
    }
  };

  const columns = [
    {
      accessorKey: 'id',
      header: 'ID',
      cell: ({ row }: any) => <span>{row.original.id}</span>,
    },
    {
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row }: any) => (
        <div>
          <div className="font-medium">{row.original.name}</div>
          <div className="text-sm text-muted-foreground">
            {row.original.brand || 'No brand'}
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'rating',
      header: 'Rating',
      cell: ({ row }: any) => (
        <div className="flex items-center gap-2">
          <StarRating rating={row.original.averageRating || 0} />
          <span className="text-sm text-muted-foreground">
            ({row.original.reviewCount || 0})
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'views',
      header: 'Views',
      cell: ({ row }: any) => (
        <span>{row.original.viewCount || 0}</span>
      ),
    },
    {
      accessorKey: 'status',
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
        <div className="flex items-center space-x-2">
          {/* Desktop: Individual icon buttons */}
          <div className="hidden md:flex items-center space-x-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => window.location.href = `/admin/lures/edit/${row.original.id}`}
              title="Edit lure"
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => window.location.href = generateLureUrl(row.original)}
              title="View lure"
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={() => handleDeleteLure(row.original.id)}
              title="Delete lure"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>

          {/* Mobile: Dropdown menu */}
          <div className="md:hidden">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-8 w-8 p-0">
                  <span className="sr-only">Open menu</span>
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => window.location.href = `/admin/lures/edit/${row.original.id}`}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => window.location.href = generateLureUrl(row.original)}>
                  <Eye className="mr-2 h-4 w-4" />
                  View
                </DropdownMenuItem>
                <DropdownMenuItem className="text-red-600" onClick={() => handleDeleteLure(row.original.id)}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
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
              setCurrentPage(1); // Reset to first page when searching
            }}
            className="max-w-sm"
          />
          <Button 
            variant="outline"
            onClick={async () => {
              console.log('🔍 Manual API test starting...');
              console.log('🔍 Token:', localStorage.getItem('token')?.substring(0, 50));
              
              try {
                const { apiRequest } = await import('@/lib/query-client');
                const result = await apiRequest('/api/admin/lures?page=1&limit=5');
                console.log('🔍 Manual API test result:', result);
              } catch (error) {
                console.error('🚨 Manual API test error:', error);
              }
            }}
          >
            Test API
          </Button>
          <Button onClick={() => window.location.href = '/admin/lures/new'}>
            Add New Lure
          </Button>
        </div>
      </div>

      {/* Sort Controls */}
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
              <SelectItem value="created_at">Created Date</SelectItem>
              <SelectItem value="view_count">Views</SelectItem>
              <SelectItem value="average_rating">Rating</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={sortOrder} onValueChange={(value) => {
            setSortOrder(value);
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

      {/* DEBUG: Raw JSON Data */}
      <div className="mt-8 p-4 bg-gray-100 border rounded-lg">
        <h3 className="text-lg font-semibold mb-4">🐛 Debug Information</h3>
        
        <div className="space-y-4">
          <div>
            <h4 className="font-medium">User Info:</h4>
            <pre className="bg-white p-2 rounded text-xs overflow-auto">
              {JSON.stringify(user, null, 2)}
            </pre>
          </div>
          
          <div>
            <h4 className="font-medium">API Response:</h4>
            <pre className="bg-white p-2 rounded text-xs overflow-auto max-h-96">
              {JSON.stringify(response, null, 2)}
            </pre>
          </div>
          
          <div>
            <h4 className="font-medium">Raw Lure Data:</h4>
            <pre className="bg-white p-2 rounded text-xs overflow-auto max-h-96">
              {JSON.stringify(lureData, null, 2)}
            </pre>
          </div>
          
          <div>
            <h4 className="font-medium">Error Info:</h4>
            <pre className="bg-white p-2 rounded text-xs overflow-auto">
              {JSON.stringify(error, null, 2)}
            </pre>
          </div>

          <div>
            <h4 className="font-medium">Auth Token Status:</h4>
            <pre className="bg-white p-2 rounded text-xs overflow-auto">
              {JSON.stringify({
                hasToken: !!localStorage.getItem('token'),
                tokenLength: localStorage.getItem('token')?.length || 0,
                tokenPreview: localStorage.getItem('token')?.substring(0, 50) + '...'
              }, null, 2)}
            </pre>
          </div>
        </div>
      </div>

      {/* Pagination Controls */}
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
            
            {/* Page numbers */}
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
  );
}

export default AdminLuresPage;