
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Creek } from '@/../../db/schema';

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

export function useCreek(id: number, isAdmin = false) {
  return useQuery({
    queryKey: [isAdmin ? '/api/admin/creeks' : '/api/creeks', id],
    enabled: !!id,
    queryFn: async () => {
      const response = await fetch(isAdmin ? `/api/admin/creeks/${id}` : `/api/creeks/${id}`);
      if (!response.ok) throw new Error('Failed to fetch creek');
      return response.json();
    },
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
