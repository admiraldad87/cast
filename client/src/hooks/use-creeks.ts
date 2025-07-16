
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Creek } from '@/../../db/schema';
import { useToast } from '@/hooks/use-toast';
import { trackCreekSlug, slugify } from '@/utils/url-helpers';

export function useCreeks(isAdmin = false) {
  return useQuery({
    queryKey: [isAdmin ? '/api/admin/creeks' : '/api/creeks'],
    queryFn: async () => {
      const response = await fetch(isAdmin ? '/api/admin/creeks' : '/api/creeks');
      if (!response.ok) throw new Error('Failed to fetch creeks');
      return response.json();
    },
  });
}

export function useCreek(id: number, isAdmin = false, forceRefresh = false) {
  const queryClient = useQueryClient();
  
  return useQuery({
    queryKey: [isAdmin ? '/api/admin/creeks' : '/api/creeks', id, forceRefresh ? 'refresh' : 'normal'],
    enabled: !!id,
    queryFn: async () => {
      // If forcing refresh, invalidate the cache first
      if (forceRefresh) {
        queryClient.removeQueries({ 
          queryKey: [isAdmin ? '/api/admin/creeks' : '/api/creeks', id]
        });
      }
      
      const url = isAdmin 
        ? `/api/admin/creeks/${id}` 
        : `/api/creeks/${id}${forceRefresh ? '?refresh=true' : ''}`;
      
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch creek');
      return response.json();
    },
    // Add retry to give more time for API to respond before showing error
    retry: 2,
    retryDelay: 1000,
    // When force refreshing, don't use stale data
    staleTime: forceRefresh ? 0 : 5 * 60 * 1000, // 5 minutes normally, 0 when forcing refresh
    // Minimum loading state time to avoid flashing
    refetchOnWindowFocus: false
  });
}

export function useRefreshCreekData() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (creekId: number) => {
      const response = await fetch(`/api/creeks/${creekId}/refresh`, {
        method: 'POST',
      });
      
      if (!response.ok) {
        throw new Error('Failed to refresh creek data');
      }
      
      return response.json();
    },
    onSuccess: (data, creekId) => {
      // Invalidate the specific creek cache to reload with fresh data
      queryClient.invalidateQueries({ 
        queryKey: ['/api/creeks', creekId]
      });
      
      toast({
        title: "Data Refreshed",
        description: "Creek data has been refreshed with the latest information from USGS",
        variant: "default",
      });
      
      return data.creek;
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to refresh creek data: ${error.message}`,
        variant: "destructive",
      });
    }
  });
}

export function useCreateCreek() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: Partial<Creek>) => {
      const response = await fetch('/api/admin/creeks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create creek');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/creeks'] });
      queryClient.invalidateQueries({ queryKey: ['/api/creeks'] });
    },
  });
}

export function useUpdateCreek() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<Creek> }) => {
      const response = await fetch(`/api/admin/creeks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update creek');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/creeks'] });
      queryClient.invalidateQueries({ queryKey: ['/api/creeks'] });
    },
  });
}

/**
 * Hook to find a creek by its slug
 * This is used to support our new URL format where we no longer have IDs in the URL
 */
export function useCreekBySlug(slug: string | null, isAdmin = false) {
  const [creekId, setCreekId] = useState<number | null>(null);
  
  // First fetch all creeks to find the one with the matching slug
  const { data: creeks, isLoading: isCreeksLoading, error: creeksError } = useQuery({
    queryKey: [isAdmin ? '/api/admin/creeks' : '/api/creeks', 'by-slug', slug],
    enabled: !!slug,
    queryFn: async () => {
      const response = await fetch(isAdmin ? '/api/admin/creeks' : '/api/creeks');
      if (!response.ok) throw new Error('Failed to fetch creeks');
      return response.json();
    },
    select: (data) => {
      if (!slug) return null;
      
      const found = data.find((creek: any) => {
        const creekSlug = slugify(creek.name);
        // Track this relationship for future lookups
        trackCreekSlug(creekSlug, creek.id);
        return creekSlug === slug;
      });
      
      return found || null;
    },
    // Add retry to give more time for API to respond before showing error
    retry: 2,
    retryDelay: 1000,
    // Minimum loading state time to avoid flashing
    refetchOnWindowFocus: false
  });
  
  // Use useEffect to update the creek ID when data changes
  useEffect(() => {
    if (creeks && creeks.id) {
      setCreekId(creeks.id);
    }
  }, [creeks]);
  
  return {
    creek: creeks,
    creekId,
    isLoading: isCreeksLoading,
    error: creeksError
  };
}
