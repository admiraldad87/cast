import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import type { LureSource } from '@shared/schema';
import { useToast } from '@/hooks/use-toast';

interface CreateSourceData {
  name: string;
  url: string;
  logoUrl?: string;
  description?: string;
  apiKey?: string;
  apiEndpoint?: string;
  affiliation?: boolean;
  affiliateCode?: string;
  parseInstructions?: Record<string, any>;
  scrapingFrequencyHours?: number;
}

interface UpdateSourceData {
  name?: string;
  url?: string;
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
  sourceName: string;
  startTime: string;
  endTime: string | null;
  status: 'started' | 'completed' | 'failed';
  luresScraped: number;
  pricesUpdated: number;
  errorMessage: string | null;
}

interface LogDetailResponse {
  id: number;
  sourceId: number;
  source: LureSource;
  startTime: string;
  endTime: string | null;
  status: 'started' | 'completed' | 'failed';
  luresScraped: number;
  pricesUpdated: number;
  errorMessage: string | null;
  logDetails: any[] | null;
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

export function useLureAdmin() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // API endpoint with direct path to ensure requests are properly routed
  const API_ENDPOINT = '/api/admin/lure-sources';
  
  // Get all sources (including inactive ones)
  const { data: sources, isLoading: sourcesLoading } = useQuery<LureSource[]>({
    queryKey: [API_ENDPOINT],
  });

  // Create a new source
  const createSource = useMutation({
    mutationFn: async (data: CreateSourceData) => {
      const response = await apiRequest('POST', API_ENDPOINT, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [API_ENDPOINT] });
      toast({
        title: 'Source Created',
        description: 'The new lure source has been created successfully.',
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
    mutationFn: async ({ id, ...data }: UpdateSourceData & { id: number }) => {
      const response = await apiRequest('PUT', `${API_ENDPOINT}/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [API_ENDPOINT] });
      toast({
        title: 'Source Updated',
        description: 'The lure source has been updated successfully.',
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
        description: 'The lure source has been deleted successfully.',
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

  // Define scraping logs endpoint
  const SCRAPING_LOGS_ENDPOINT = '/api/lure-prices/admin/scraping-logs';

  // Get scraping logs
  const getScrapingLogs = (page = 1, limit = 20) => {
    return useQuery<LogsResponse>({
      queryKey: [SCRAPING_LOGS_ENDPOINT, { page, limit }],
    });
  };

  // Get log details
  const getLogDetails = (logId: number) => {
    return useQuery<LogDetailResponse>({
      queryKey: [`${SCRAPING_LOGS_ENDPOINT}/${logId}`],
      enabled: !!logId,
    });
  };

  // Trigger scraping for a source
  const triggerScraping = useMutation({
    mutationFn: async (sourceId: number) => {
      const response = await apiRequest('POST', `${API_ENDPOINT}/${sourceId}/scrape`);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: 'Scraping Started',
        description: `Scraping job started for ${data.sourceName}.`,
        variant: 'success',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to Start Scraping',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return {
    sources,
    sourcesLoading,
    createSource: createSource.mutateAsync,
    updateSource: updateSource.mutateAsync,
    deleteSource: deleteSource.mutateAsync,
    getScrapingLogs,
    getLogDetails,
    triggerScraping: triggerScraping.mutateAsync,
  };
}