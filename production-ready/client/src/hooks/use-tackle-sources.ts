import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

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
  const { toast } = useToast();
  const [logsPage, setLogsPage] = useState(1);
  const [logsLimit, setLogsLimit] = useState(10);
  
  // Fetch all tackle sources
  const { 
    data: sources, 
    isLoading: sourcesLoading,
    error: sourcesError,
    refetch: refetchSources
  } = useQuery({
    queryKey: ['/api/admin/tackle-sources'],
    queryFn: async () => {
      console.log('Fetching tackle sources from API');
      try {
        const res = await apiRequest('GET', '/api/admin/tackle-sources');
        const data = await res.json();
        console.log('Tackle sources API response:', data);
        return data;
      } catch (error) {
        console.error('Error fetching tackle sources:', error);
        toast({
          title: 'API Error',
          description: `Failed to fetch tackle sources: ${error instanceof Error ? error.message : String(error)}`,
          variant: 'destructive',
        });
        throw error;
      }
    }
  });
  
  // Create a new source
  const createMutation = useMutation({
    mutationFn: async (data: CreateSourceData) => {
      const res = await apiRequest('POST', '/api/admin/tackle-sources', data);
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Tackle source created successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/tackle-sources'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: `Failed to create tackle source: ${error.message}`,
        variant: 'destructive',
      });
    }
  });
  
  // Update source
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: Partial<TackleSource> }) => {
      const res = await apiRequest('PUT', `/api/admin/tackle-sources/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Tackle source updated successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/tackle-sources'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: `Failed to update tackle source: ${error.message}`,
        variant: 'destructive',
      });
    }
  });
  
  // Delete source
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest('DELETE', `/api/admin/tackle-sources/${id}`);
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Tackle source deleted successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/tackle-sources'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: `Failed to delete tackle source: ${error.message}`,
        variant: 'destructive',
      });
    }
  });
  
  // Trigger scraping
  const scrapeMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest('POST', `/api/admin/tackle-sources/${id}/scrape`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/tackle-sources'] });
    }
  });
  
  // Get logs for a specific source
  const getSourceLogs = async (sourceId: number, page = logsPage, limit = logsLimit) => {
    const res = await apiRequest('GET', `/api/admin/tackle-sources/${sourceId}/logs?page=${page}&limit=${limit}`);
    return res.json() as Promise<LogsResponse>;
  };
  
  // Helper functions to simplify the API
  const createSource = (data: CreateSourceData) => createMutation.mutate(data);
  const updateSource = (id: number, data: Partial<TackleSource>) => updateMutation.mutate({ id, data });
  const deleteSource = (id: number) => deleteMutation.mutate(id);
  const triggerScraping = (id: number) => scrapeMutation.mutate(id);
  
  return {
    sources,
    sourcesLoading,
    createSource,
    updateSource,
    deleteSource,
    triggerScraping,
    getSourceLogs,
    logsPage,
    setLogsPage,
    logsLimit,
    setLogsLimit,
    refetchSources
  };
}