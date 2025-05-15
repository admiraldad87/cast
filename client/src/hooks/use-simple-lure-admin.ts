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
  isActive?: boolean;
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

/**
 * Simplified hook for lure admin functionality
 * Uses a more direct API path that doesn't rely on complex routing
 */
export function useSimpleLureAdmin() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // New simplified API endpoint
  const API_ENDPOINT = '/api/lure-admin/sources';
  
  // Get all sources
  const { data: sources, isLoading: sourcesLoading, error } = useQuery<LureSource[]>({
    queryKey: [API_ENDPOINT],
    onSuccess: (data) => {
      console.log('Sources retrieved successfully:', data);
    },
    onError: (err) => {
      console.error('Error fetching sources:', err);
    }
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

  return {
    sources,
    sourcesLoading,
    error,
    createSource: createSource.mutateAsync,
    updateSource: updateSource.mutateAsync,
    deleteSource: deleteSource.mutateAsync,
  };
}