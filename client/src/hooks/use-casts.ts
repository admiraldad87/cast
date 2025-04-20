import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Cast } from '@db/schema';

export function useCasts({ sort = 'latest' }: { sort?: 'latest' | 'random' } = {}) {
  const queryClient = useQueryClient();

  const { data: casts, isLoading } = useQuery<Cast[]>({
    queryKey: ['/api/casts', { sort }],
    staleTime: 1000 * 60, // 1 minute
  });

  const createCast = useMutation({
    mutationFn: async (cast: Partial<Cast>) => {
      const res = await fetch('/api/casts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cast),
        credentials: 'include',
      });

      if (!res.ok) {
        const error = await res.text();
        throw new Error(error || 'Failed to create cast');
      }

      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/casts'] });
    },
  });

  const likeCast = useMutation({
    mutationFn: async (castId: number) => {
      const res = await fetch(`/api/casts/${castId}/like`, {
        method: 'POST',
        credentials: 'include',
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/casts'] });
    },
  });

  const updateCast = useMutation({
    mutationFn: async ({ id, cast }: { id: number; cast: Partial<Cast> }) => {
      const res = await fetch(`/api/admin/casts/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cast),
        credentials: 'include',
      });

      if (!res.ok) {
        const error = await res.text();
        throw new Error(error || 'Failed to update cast');
      }

      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/casts'] });
    },
  });

  return {
    casts,
    isLoading,
    createCast: createCast.mutateAsync,
    likeCast: likeCast.mutateAsync,
    updateCast: updateCast.mutateAsync,
  };
}