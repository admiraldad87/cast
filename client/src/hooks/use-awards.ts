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
 * Hook to give an award to a cast or comment
 * @returns Mutation for awarding content
 */
export function useGiveAward() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (params: { 
      castId?: number; 
      resourceId?: number;
      resourceType?: 'cast' | 'comment';
      awardTypeId: number 
    }) => {
      // If resourceType and resourceId are provided, use the new generic endpoint
      if (params.resourceType && params.resourceId) {
        return apiRequest(`/api/awards`, {
          method: 'POST',
          data: {
            resourceType: params.resourceType,
            resourceId: params.resourceId,
            awardTypeId: params.awardTypeId
          },
        });
      }
      
      // For backward compatibility with existing code
      if (params.castId) {
        return apiRequest(`/api/awards/cast/${params.castId}`, {
          method: 'POST',
          data: { awardTypeId: params.awardTypeId },
        });
      }
      
      throw new Error('Invalid parameters: must provide either castId or (resourceType and resourceId)');
    },
    onSuccess: async (data, variables) => {
      // Invalidate relevant queries to refresh data
      if (variables.castId) {
        queryClient.invalidateQueries({ 
          queryKey: [`/api/awards/cast/${variables.castId}`] 
        });
      }
      
      if (variables.resourceType === 'comment' && variables.resourceId) {
        // Get the comment to find its castId
        const comment = await fetch(`/api/comments/${variables.resourceId}`).then(res => res.json());
        
        if (comment && comment.castId) {
          // Invalidate both cast comments and specific comment queries
          queryClient.invalidateQueries({ 
            queryKey: [`/api/casts/${comment.castId}/comments`] 
          });
          
          queryClient.invalidateQueries({ 
            queryKey: [`/api/comments/${variables.resourceId}`] 
          });
        } else {
          // Fallback to invalidating all comments if we can't get the specific castId
          queryClient.invalidateQueries({ 
            queryKey: ['/api/comments'] 
          });
        }
      }
      
      // Always invalidate bass coins balance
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