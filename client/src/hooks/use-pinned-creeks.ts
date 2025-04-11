import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

export type UpdatePinnedCreeksParams = {
  userId: number;
  creeks: {
    id: number;
    order: number;
  }[];
};

export type AddPinnedCreekParams = {
  userId: number;
  creekId: number;
};

/**
 * Hook to fetch pinned creeks for a user
 */
export const usePinnedCreeks = (userId: number) => {
  return useQuery({
    queryKey: ['/api/creek-pins', userId],
    queryFn: async () => {
      const response = await apiRequest(`/api/creek-pins?userId=${userId}`);
      return response.json();
    },
    enabled: !!userId
  });
};

/**
 * Hook to update the order of pinned creeks
 */
export const useUpdatePinnedCreeks = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (params: UpdatePinnedCreeksParams) => {
      const response = await fetch('/api/creek-pins/reorder', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: params.userId,
          pins: params.creeks
        })
      });
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: ['/api/creek-pins']});
    }
  });
};

/**
 * Hook to add a creek to pinned creeks
 */
export const useAddPinnedCreek = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (params: AddPinnedCreekParams) => {
      const response = await fetch('/api/creek-pins', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: params.userId,
          creekId: params.creekId
        })
      });
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: ['/api/creek-pins']});
    }
  });
};

/**
 * Hook to remove a creek from pinned creeks
 */
export const useRemovePinnedCreek = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (pinId: number) => {
      const response = await fetch(`/api/creek-pins/${pinId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: ['/api/creek-pins']});
    }
  });
};