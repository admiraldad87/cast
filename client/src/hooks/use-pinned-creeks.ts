import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';

// Hook to get pinned creeks for a user
export const usePinnedCreeks = (userId: number) => {
  return useQuery({
    queryKey: ['pinnedCreeks', userId],
    queryFn: async () => {
      const response = await apiRequest(`/api/creek-pins?userId=${userId}`);
      return response;
    },
    enabled: !!userId
  });
};

// Hook to update the pinned creeks order
export const useUpdatePinnedCreeks = () => {
  return useMutation({
    mutationFn: async (data: { 
      userId: number; 
      creeks: { id: number; order: number }[] 
    }) => {
      const response = await apiRequest('/api/creek-pins/update-order', {
        method: 'POST',
        data
      });
      return response;
    },
    onSuccess: () => {
      // Invalidate the pinned creeks query to refresh data
      queryClient.invalidateQueries(['pinnedCreeks']);
    }
  });
};

// Hook to add a creek to pinned creeks
export const useAddPinnedCreek = () => {
  return useMutation({
    mutationFn: async (data: { userId: number; creekId: number }) => {
      const response = await apiRequest('/api/creek-pins', {
        method: 'POST',
        data
      });
      return response;
    },
    onSuccess: () => {
      // Invalidate the pinned creeks query to refresh data
      queryClient.invalidateQueries(['pinnedCreeks']);
    }
  });
};

// Hook to remove a creek from pinned creeks
export const useRemovePinnedCreek = () => {
  return useMutation({
    mutationFn: async (pinId: number) => {
      const response = await apiRequest(`/api/creek-pins/${pinId}`, {
        method: 'DELETE'
      });
      return response;
    },
    onSuccess: () => {
      // Invalidate the pinned creeks query to refresh data
      queryClient.invalidateQueries(['pinnedCreeks']);
    }
  });
};