
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Creek } from '@/../../db/schema';

export function useCreeks() {
  return useQuery({
    queryKey: ['/api/creeks'],
  });
}

export function useCreek(id: number) {
  return useQuery({
    queryKey: ['/api/creeks', id],
    enabled: !!id,
  });
}

export function useCreateCreek() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: Partial<Creek>) => {
      const response = await fetch('/api/creeks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create creek');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/creeks'] });
    },
  });
}

export function useUpdateCreek() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<Creek> }) => {
      const response = await fetch(`/api/creeks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update creek');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/creeks'] });
    },
  });
}
