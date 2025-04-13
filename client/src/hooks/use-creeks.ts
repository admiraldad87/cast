
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Creek } from '@/../../db/schema';
import { useToast } from '@/hooks/use-toast';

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
  return useQuery({
    queryKey: [isAdmin ? '/api/admin/creeks' : '/api/creeks', id, forceRefresh ? 'refresh' : 'normal'],
    enabled: !!id,
    queryFn: async () => {
      const url = isAdmin 
        ? `/api/admin/creeks/${id}` 
        : `/api/creeks/${id}${forceRefresh ? '?refresh=true' : ''}`;
      
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch creek');
      return response.json();
    },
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
