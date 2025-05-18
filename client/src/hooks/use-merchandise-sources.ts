import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

export interface MerchandiseSource {
  id: number;
  name: string;
  url: string;
  logoUrl: string | null;
  description: string | null;
  isActive: boolean;
  apiKey: string | null;
  apiEndpoint: string | null;
  affiliation: boolean;
  affiliateCode: string | null;
  parseInstructions: {
    priceSelector: string;
    urlSelector: string;
    inStockSelector: string;
  } | null;
  scrapingFrequencyHours: number;
  lastScrapedAt: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number | null;
}

export interface CreateMerchandiseSourceData {
  name: string;
  url: string;
  logoUrl?: string | null;
  description?: string | null;
  isActive?: boolean;
  apiKey?: string | null;
  apiEndpoint?: string | null;
  affiliation?: boolean;
  affiliateCode?: string | null;
  parseInstructions?: {
    priceSelector: string;
    urlSelector: string;
    inStockSelector: string;
  } | null;
  scrapingFrequencyHours?: number;
}

export interface UpdateMerchandiseSourceData extends CreateMerchandiseSourceData {
  id: number;
}

export interface TestScrapeParams {
  sourceId: number;
  searchTerm: string;
}

export interface TestScrapeResponse {
  success: boolean;
  price: string | null;
  url: string | null;
  inStock: boolean;
  message: string;
}

/**
 * Hook for managing merchandise sources
 */
export function useMerchandiseSources() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Get all merchandise sources
  const { data: sources, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/admin/merchandise-sources'],
    // Use the default queryFn from queryClient which will automatically include the auth token
  });
  
  // Create a new merchandise source
  const createSourceMutation = useMutation({
    mutationFn: async (data: CreateMerchandiseSourceData) => {
      // Get token from localStorage for authenticated admin request
      const token = localStorage.getItem('auth_token');
      
      const response = await fetch('/api/admin/merchandise-sources', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify(data)
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create merchandise source');
      }
      
      return response.json() as Promise<MerchandiseSource>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/merchandise-sources'] });
      toast({
        title: 'Success',
        description: 'Merchandise source created successfully',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to create merchandise source: ${error.message}`,
        variant: 'destructive',
      });
    },
  });
  
  // Update an existing merchandise source
  const updateSourceMutation = useMutation({
    mutationFn: async (data: UpdateMerchandiseSourceData) => {
      const { id, ...updateData } = data;
      // Get token from localStorage for authenticated admin request
      const token = localStorage.getItem('auth_token');
      
      const response = await fetch(`/api/admin/merchandise-sources/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify(updateData)
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update merchandise source');
      }
      
      return response.json() as Promise<MerchandiseSource>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/merchandise-sources'] });
      toast({
        title: 'Success',
        description: 'Merchandise source updated successfully',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to update merchandise source: ${error.message}`,
        variant: 'destructive',
      });
    },
  });
  
  // Delete a merchandise source
  const deleteSourceMutation = useMutation({
    mutationFn: async (id: number) => {
      // Get token from localStorage for authenticated admin request
      const token = localStorage.getItem('auth_token');
      
      const response = await fetch(`/api/admin/merchandise-sources/${id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        }
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to delete merchandise source');
      }
      
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/merchandise-sources'] });
      toast({
        title: 'Success',
        description: 'Merchandise source deleted successfully',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to delete merchandise source: ${error.message}`,
        variant: 'destructive',
      });
    },
  });
  
  // Test scrape from a source
  const testScrapeMutation = useMutation({
    mutationFn: async (params: TestScrapeParams): Promise<TestScrapeResponse> => {
      const { sourceId, searchTerm } = params;
      
      // Get token from localStorage for authenticated admin request
      const token = localStorage.getItem('auth_token');
      
      const response = await fetch(`/api/admin/merchandise-sources/test-scrape`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({ sourceId, searchTerm })
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to test scrape merchandise source');
      }
      
      return response.json() as Promise<TestScrapeResponse>;
    },
  });
  
  return {
    sources,
    isLoading,
    error,
    refetch,
    createSource: createSourceMutation.mutate,
    updateSource: updateSourceMutation.mutate,
    deleteSource: deleteSourceMutation.mutate,
    testScrape: testScrapeMutation.mutate,
    isCreating: createSourceMutation.isPending,
    isUpdating: updateSourceMutation.isPending,
    isDeleting: deleteSourceMutation.isPending,
    isTesting: testScrapeMutation.isPending,
  };
}