import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { apiRequest } from '@/lib/queryClient';
import { AwardType } from '@db/schema';

/**
 * Hook for handling awards functionality
 */
export function useAwards() {
  const queryClient = useQueryClient();
  const { user, isLoggedIn } = useUser();
  
  // Fetch available award types
  const { data: awardTypes, isLoading: isLoadingAwardTypes } = useQuery({
    queryKey: ['/api/awards/types'],
    queryFn: async () => {
      const response = await apiRequest('/api/awards/types');
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to fetch award types');
      }
      return response.json();
    }
  });

  // Fetch user's balance for purchasing awards
  const { data: userBalance, isLoading: isLoadingBalance } = useQuery({
    queryKey: ['/api/basscoins/balance'],
    queryFn: async () => {
      if (!isLoggedIn) return { balance: 0 };
      
      const response = await apiRequest('/api/basscoins/balance');
      if (!response.ok) {
        return { balance: 0 };
      }
      return response.json();
    },
    enabled: !!user && isLoggedIn
  });

  // Grant award mutation
  const { mutate: grantAward, isPending: isGrantingAward } = useMutation({
    mutationFn: async ({ 
      awardTypeId, 
      resourceType, 
      resourceId, 
      message = ""
    }: { 
      awardTypeId: number, 
      resourceType: 'cast' | 'comment', 
      resourceId: number, 
      message?: string 
    }) => {
      if (!isLoggedIn) {
        toast({
          title: "Login Required",
          description: "You need to login to give awards",
          variant: "destructive"
        });
        return;
      }
      
      // Check if user has enough balance
      const selectedAward = awardTypes?.find((award: AwardType) => award.id === awardTypeId);
      if (!selectedAward) {
        throw new Error('Invalid award type');
      }
      
      if (userBalance && userBalance.balance < selectedAward.bassCoinsPrice) {
        toast({
          title: "Insufficient Bass Coins",
          description: `You need ${selectedAward.bassCoinsPrice} Bass Coins to give this award`,
          variant: "destructive"
        });
        return;
      }
      
      const response = await apiRequest('/api/awards', {
        method: 'POST',
        data: {
          awardTypeId,
          resourceType,
          resourceId,
          message
        }
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to grant award');
      }
      
      return response.json();
    },
    onSuccess: (_, variables) => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['/api/basscoins/balance'] });
      
      if (variables.resourceType === 'cast') {
        queryClient.invalidateQueries({ queryKey: ['/api/casts', variables.resourceId] });
        queryClient.invalidateQueries({ queryKey: ['/api/casts'] });
      } else {
        queryClient.invalidateQueries({ queryKey: ['/api/comments', variables.resourceId] });
        queryClient.invalidateQueries({ queryKey: ['/api/comments'] });
      }
      
      toast({
        title: "Award Given",
        description: "Your award has been given successfully!",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to give award",
        variant: "destructive"
      });
    }
  });
  
  // Fetch awards for a resource
  const getResourceAwards = (resourceType: 'cast' | 'comment', resourceId: number) => {
    const { data } = useQuery({
      queryKey: [`/api/awards/${resourceType}`, resourceId],
      queryFn: async () => {
        const response = await fetch(`/api/awards/${resourceType}/${resourceId}`, {
          credentials: 'include'
        });
        if (!response.ok) return [];
        return response.json();
      }
    });
    
    return data || [];
  };
  
  return {
    awardTypes,
    isLoadingAwardTypes,
    userBalance,
    isLoadingBalance,
    grantAward,
    isGrantingAward,
    getResourceAwards,
    isLoggedIn
  };
}