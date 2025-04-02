import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { toast } from '@/hooks/use-toast';

// Define the award type interface
export interface AwardType {
  id: number;
  name: string;
  iconUrl: string;
  description?: string;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  bassCoinsPrice: number;
}

/**
 * General purpose awards hook for use in components
 */
export function useAwards() {
  const awardTypes = useAwardTypes();
  const giveAward = useGiveAward();
  
  return {
    awardTypes,
    giveAward,
  };
}

/**
 * Hook to fetch award types
 * @returns Award types data and loading state
 */
export function useAwardTypes() {
  return useQuery({
    queryKey: ['/api/awards/types'],
    queryFn: async () => {
      const response = await fetch('/api/awards/types');
      if (!response.ok) {
        throw new Error('Failed to fetch award types');
      }
      return response.json();
    },
  });
}

/**
 * Hook to give an award to a cast
 * @returns Mutation for awarding a cast
 */
export function useGiveAward() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ castId, awardTypeId }: { castId: number; awardTypeId: number }) => {
      return apiRequest(`/api/awards/cast/${castId}`, {
        method: 'POST',
        data: { awardTypeId },
      });
    },
    onSuccess: (data, variables) => {
      // Invalidate relevant queries to refresh data
      queryClient.invalidateQueries({ 
        queryKey: [`/api/awards/cast/${variables.castId}`] 
      });
      queryClient.invalidateQueries({ 
        queryKey: ['/api/bass-coins/balance'] 
      });
      
      // Show success toast
      toast({
        title: "Award Given! 🏆",
        description: data.message || "Your award has been successfully given.",
      });
    },
    onError: (error: any) => {
      // Show error toast
      toast({
        title: "Couldn't Give Award",
        description: error.message || "There was an error giving the award. Please try again.",
        variant: "destructive",
      });
    }
  });
}