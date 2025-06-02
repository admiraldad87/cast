import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { HelmetProvider, Helmet } from 'react-helmet-async';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DataTable } from '@/components/ui/data-table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { StarRating } from '@/components/ui/star-rating';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/query-client';
import { Trash2, Edit, Eye, MoreVertical } from 'lucide-react';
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

  // Fetch all lures for admin
  const { data: lures, isLoading, error } = useQuery({
    queryKey: ['/api/admin/lures'],
    retry: false, // Don't retry on 403 errors
    // TanStack Query v5 doesn't support onError at this level, we'll handle errors with an empty array fallback
  });

  // Handle null/undefined data safely by providing an empty array as fallback
  const lureData = Array.isArray(lures) ? lures : [];

  // Log error if needed but keep app running
  if (error) {
    console.error('Error fetching lures:', error);
  }

  const filteredLures = lureData.length > 0 
    ? lureData.filter((lure: any) => 
        (lure.name?.toLowerCase() || '').includes(search.toLowerCase()) ||
        (lure.description?.toLowerCase() || '').includes(search.toLowerCase())
      ) 
    : [];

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

  const handleDeleteLure = async (id: number) => {
    const apiUrl = `/api/admin/lures/${id}`;
    console.log('🗑️ DELETE TRASH CAN CLICKED');
    console.log('📍 API Endpoint URL:', apiUrl);
    console.log('🔢 Lure ID:', id);

    const token = getStoredToken();
    console.log('🔑 Raw token from localStorage:', token);
    console.log('🔑 Auth Token Available:', !!token);
    console.log('🔑 Token length:', token ? token.length : 0);

    if (!token) {
      console.error('❌ No authentication token found!');
      toast({
        title: 'Authentication Error',
        description: 'Please log in again to delete lures.',
        variant: 'destructive',
      });
      return;
    }

    try {
      console.log('📤 Making DELETE request to:', apiUrl);
      console.log('📤 Authorization header will be:', `Bearer ${token.substring(0, 20)}...`);

      const response = await fetch(apiUrl, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('📥 Response Status:', response.status);
      console.log('📥 Response Status Text:', response.statusText);
      console.log('📥 Response OK:', response.ok);
      console.log('📥 Response Headers:', Object.fromEntries(response.headers.entries()));

      if (!response.ok) {
        const errorText = await response.text();
        console.log('❌ Error Response Body:', errorText);
        throw new Error(`Failed to delete lure: ${response.statusText} - ${errorText}`);
      }

      const responseData = await response.text();
      console.log('✅ Success Response Body:', responseData);

      // Test if the endpoint is working by making a test request
      console.log('🧪 Testing endpoint accessibility...');
      const testResponse = await fetch('/api/admin/lures', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      console.log('🧪 Test GET /api/admin/lures Status:', testResponse.status);
      console.log('🧪 Endpoint is accessible:', testResponse.ok);

      // Invalidate and refetch
      await queryClient.invalidateQueries({ queryKey: ['/api/admin/lures'] });

      toast({
        title: 'Success',
        description: 'Lure deleted successfully',
      });
    } catch (error) {
      console.error('💥 Error deleting lure:', error);
      console.error('💥 Error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : null,
        apiUrl,
        id
      });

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
            {row.original.categoryName || 'Uncategorized'}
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
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-sm"
          />
          <Button onClick={() => window.location.href = '/admin/lures/new'}>
            Add New Lure
          </Button>
        </div>
      </div>

      <DataTable 
        columns={columns} 
        data={filteredLures}
        isLoading={isLoading}
        noResultsMessage={error ? "Error loading lures. Please check your permissions." : "No lures found"}
      />
    </div>
  );
}

export default AdminLuresPage;