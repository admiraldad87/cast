import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { adminApiRequest } from '@/lib/adminApi';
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
    queryFn: async () => {
      // Get JWT token directly from localStorage
      const token = localStorage.getItem('auth_token');
      
      // Make the request with explicit auth headers
      const response = await fetch('/api/admin/merchandise-sources', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        credentials: 'include',
      });
      
      if (!response.ok) {
        // Try to get detailed error info
        const errorText = await response.text();
        let errorMessage;
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.message || errorData.error || `${response.status}: ${response.statusText}`;
        } catch (e) {
          errorMessage = `${response.status}: ${response.statusText} - ${errorText.substring(0, 100)}`;
        }
        
        throw new Error(`Failed to fetch merchandise sources: ${errorMessage}`);
      }
      
      return response.json();
    }
  });
  
  // Create a new merchandise source
  const createSourceMutation = useMutation({
    mutationFn: async (data: CreateMerchandiseSourceData) => {
      // Get JWT token directly from localStorage
      const token = localStorage.getItem('auth_token');
      
      // Make the request with explicit auth headers
      const response = await fetch('/api/admin/merchandise-sources', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        credentials: 'include',
        body: JSON.stringify(data)
      });
      
      if (!response.ok) {
        // Try to get detailed error info
        const errorText = await response.text();
        let errorMessage;
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.message || errorData.error || `${response.status}: ${response.statusText}`;
        } catch (e) {
          errorMessage = `${response.status}: ${response.statusText} - ${errorText.substring(0, 100)}`;
        }
        
        throw new Error(`Failed to create merchandise source: ${errorMessage}`);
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
      
      // Get JWT token directly from localStorage
      const token = localStorage.getItem('auth_token');
      
      // Make the request with explicit auth headers
      const response = await fetch(`/api/admin/merchandise-sources/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        credentials: 'include',
        body: JSON.stringify(updateData)
      });
      
      if (!response.ok) {
        // Try to get detailed error info
        const errorText = await response.text();
        let errorMessage;
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.message || errorData.error || `${response.status}: ${response.statusText}`;
        } catch (e) {
          errorMessage = `${response.status}: ${response.statusText} - ${errorText.substring(0, 100)}`;
        }
        
        throw new Error(`Failed to update merchandise source: ${errorMessage}`);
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
      // Get JWT token directly from localStorage
      const token = localStorage.getItem('auth_token');
      
      // Make the request with explicit auth headers
      const response = await fetch(`/api/admin/merchandise-sources/${id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        credentials: 'include',
      });
      
      if (!response.ok) {
        // Try to get detailed error info
        const errorText = await response.text();
        let errorMessage;
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.message || errorData.error || `${response.status}: ${response.statusText}`;
        } catch (e) {
          errorMessage = `${response.status}: ${response.statusText} - ${errorText.substring(0, 100)}`;
        }
        
        throw new Error(`Failed to delete merchandise source: ${errorMessage}`);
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
      // Get JWT token directly from localStorage
      const token = localStorage.getItem('auth_token');
      
      // Make the request with explicit auth headers
      const response = await fetch('/api/admin/merchandise-sources/test-scrape', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        credentials: 'include',
        body: JSON.stringify(params)
      });
      
      if (!response.ok) {
        // Try to get detailed error info
        const errorText = await response.text();
        let errorMessage;
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.message || errorData.error || `${response.status}: ${response.statusText}`;
        } catch (e) {
          errorMessage = `${response.status}: ${response.statusText} - ${errorText.substring(0, 100)}`;
        }
        
        throw new Error(`Failed to test scraping: ${errorMessage}`);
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