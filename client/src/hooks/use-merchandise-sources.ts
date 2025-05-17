import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

// Define types for merchandise sources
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
    priceSelector?: string;
    urlSelector?: string;
    inStockSelector?: string;
  } | null;
  lastScrapedAt: string | null;
  scrapingFrequencyHours: number;
  createdAt: string;
  updatedAt: string;
  createdBy: number | null;
}

export interface CreateMerchandiseSourceData {
  name: string;
  url: string;
  logoUrl?: string;
  description?: string;
  isActive?: boolean;
  apiKey?: string;
  apiEndpoint?: string;
  affiliation?: boolean;
  affiliateCode?: string;
  parseInstructions?: {
    priceSelector?: string;
    urlSelector?: string;
    inStockSelector?: string;
  };
  scrapingFrequencyHours?: number;
}

export interface UpdateMerchandiseSourceData extends CreateMerchandiseSourceData {
  id: number;
}

export interface TestScrapeParams {
  sourceId: number;
  searchTerm: string;
}

export interface TestScrapeResult {
  success: boolean;
  price: number | null;
  url: string | null;
  inStock: boolean;
  message: string;
}

export function useMerchandiseSources() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // API endpoint path
  const API_ENDPOINT = '/api/admin/merchandise-sources';
  
  // Get all sources
  const { 
    data: sources, 
    isLoading: sourcesLoading,
    error: sourcesError,
    refetch
  } = useQuery<MerchandiseSource[]>({
    queryKey: [API_ENDPOINT],
    enabled: true,
  });

  // Get a single source by ID
  const getSourceById = (id: number) => {
    return sources?.find(source => source.id === id) || null;
  };

  // Create a new source
  const createSource = useMutation({
    mutationFn: async (data: CreateMerchandiseSourceData) => {
      const response = await apiRequest('POST', API_ENDPOINT, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [API_ENDPOINT] });
      toast({
        title: 'Source Created',
        description: 'The new merchandise source has been created successfully.',
        variant: 'success',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to Create Source',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Update a source
  const updateSource = useMutation({
    mutationFn: async ({ id, ...data }: UpdateMerchandiseSourceData) => {
      const response = await apiRequest('PUT', `${API_ENDPOINT}/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [API_ENDPOINT] });
      toast({
        title: 'Source Updated',
        description: 'The merchandise source has been updated successfully.',
        variant: 'success',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to Update Source',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Delete a source
  const deleteSource = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest('DELETE', `${API_ENDPOINT}/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [API_ENDPOINT] });
      toast({
        title: 'Source Deleted',
        description: 'The merchandise source has been deleted successfully.',
        variant: 'success',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to Delete Source',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Test scraping from a source
  const testScrape = useMutation({
    mutationFn: async ({ sourceId, searchTerm }: TestScrapeParams) => {
      const response = await apiRequest('POST', `${API_ENDPOINT}/${sourceId}/test-scrape`, { searchTerm });
      return response.json() as Promise<TestScrapeResult>;
    },
    onSuccess: (data) => {
      if (data.success) {
        toast({
          title: 'Scrape Test Successful',
          description: `Found price: $${data.price} (${data.inStock ? 'In Stock' : 'Out of Stock'})`,
          variant: 'success',
        });
      } else {
        toast({
          title: 'Scrape Test Results',
          description: data.message || 'No price information found',
          variant: 'default',
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: 'Scrape Test Failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return {
    sources,
    sourcesLoading,
    sourcesError,
    getSourceById,
    createSource,
    updateSource,
    deleteSource,
    testScrape,
    refetch
  };
}