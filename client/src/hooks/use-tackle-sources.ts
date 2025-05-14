import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/query-client';
import { useToast } from '@/hooks/use-toast';

// Types
interface TackleSource {
  id: number;
  name: string;
  url: string;
  logoUrl?: string;
  description?: string;
  isActive: boolean;
  apiKey?: string;
  apiEndpoint?: string;
  affiliation?: boolean;
  affiliateCode?: string;
  parseInstructions?: Record<string, any>;
  lastScrapedAt?: string;
  scrapingFrequencyHours?: number;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: number;
}

interface CreateSourceData {
  name: string;
  url: string;
  logoUrl?: string;
  description?: string;
  isActive?: boolean;
  apiKey?: string;
  apiEndpoint?: string;
  affiliation?: boolean;
  affiliateCode?: string;
  parseInstructions?: Record<string, any>;
  scrapingFrequencyHours?: number;
}

interface ScrapingLog {
  id: number;
  sourceId: number;
  startTime: string;
  endTime?: string;
  status: 'started' | 'completed' | 'failed';
  luresScraped: number;
  pricesUpdated: number;
  errorMessage?: string;
  logDetails?: Record<string, any>;
}

interface LogsResponse {
  logs: ScrapingLog[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export function useTackleSources() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // API endpoint for tackle sources
  const API_ENDPOINT = '/api/admin/tackle-sources';
  
  // Get all sources (including inactive ones)
  const { data: sources, isLoading: sourcesLoading } = useQuery<TackleSource[]>({
    queryKey: [API_ENDPOINT],
  });

  // Create a new source
  const createSourceMutation = useMutation({
    mutationFn: async (data: CreateSourceData) => {
      const response = await apiRequest(API_ENDPOINT, {
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [API_ENDPOINT] });
      toast({
        title: 'Source Created',
        description: 'The new tackle source has been created successfully.',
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

  // Update an existing source
  const updateSourceMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<CreateSourceData> }) => {
      const response = await apiRequest(`${API_ENDPOINT}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [API_ENDPOINT] });
      toast({
        title: 'Source Updated',
        description: 'The tackle source has been updated successfully.',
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
  const deleteSourceMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest(`${API_ENDPOINT}/${id}`, {
        method: 'DELETE'
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [API_ENDPOINT] });
      toast({
        title: 'Source Deleted',
        description: 'The tackle source has been deleted successfully.',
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

  // Trigger price scraping for a specific source
  const triggerScrapingMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest(`${API_ENDPOINT}/${id}/scrape`, {
        method: 'POST'
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Scraping Started',
        description: 'Price scraping has been initiated for the selected source.',
      });
      // Don't invalidate the query here because scraping might take time
      // Instead, we can add a polling mechanism if needed
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to Start Scraping',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Helper functions that implement the mutations
  const createSource = (data: CreateSourceData) => {
    createSourceMutation.mutate(data);
  };

  const updateSource = (id: number, data: Partial<CreateSourceData>) => {
    updateSourceMutation.mutate({ id, data });
  };

  const deleteSource = (id: number) => {
    // Add confirmation dialog logic here if needed
    if (window.confirm('Are you sure you want to delete this tackle source? This action cannot be undone.')) {
      deleteSourceMutation.mutate(id);
    }
  };

  const triggerScraping = (id: number) => {
    triggerScrapingMutation.mutate(id);
  };

  return {
    sources,
    sourcesLoading,
    createSource,
    updateSource,
    deleteSource,
    triggerScraping,
  };
}