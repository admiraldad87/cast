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
    queryKey: ['merchandise-sources'],
    queryFn: async () => {
      try {
        const response = await apiRequest('GET', '/api/admin/merchandise-sources');
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json() as Promise<MerchandiseSource[]>;
      } catch (err) {
        console.error('Error fetching merchandise sources:', err);
        throw err;
      }
    },
  });
  
  // Create a new merchandise source
  const createSourceMutation = useMutation({
    mutationFn: async (data: CreateMerchandiseSourceData) => {
      const response = await apiRequest('POST', '/api/admin/merchandise-sources', data);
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
      const response = await apiRequest('PUT', `/api/admin/merchandise-sources/${id}`, updateData);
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
      await apiRequest('DELETE', `/api/admin/merchandise-sources/${id}`);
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
      const response = await apiRequest(
        'POST', 
        `/api/admin/merchandise-sources/${sourceId}/test-scrape`, 
        { searchTerm }
      );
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