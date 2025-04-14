import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useUser } from './use-user';
import { apiRequest } from '@/lib/queryClient';

interface TutorialProgress {
  tutorialId: number;
  userId: number;
  currentStep: number;
  completed: boolean;
  skipped: boolean;
  completedAt?: string;
}

export function useTutorial(tutorialId = 1) {
  const { user } = useUser();
  const queryClient = useQueryClient();
  
  // Get tutorial status
  const tutorialQuery = useQuery({
    queryKey: ['/api/tutorials/status', tutorialId],
    queryFn: async () => {
      const response = await apiRequest(`/api/tutorials/status?tutorialId=${tutorialId}`, {
        method: 'GET'
      });
      return response;
    },
    enabled: !!user?.id,
    retry: false,
  });
  
  // Update tutorial progress
  const updateProgress = useMutation({
    mutationFn: async (data: { 
      step?: number; 
      completed?: boolean; 
      skipped?: boolean;
    }) => {
      return apiRequest('/api/tutorials/progress', {
        method: 'POST',
        data: {
          tutorialId,
          ...data
        }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ['/api/tutorials/status', tutorialId] 
      });
    }
  });
  
  // Get tutorial details
  const tutorialDetailsQuery = useQuery({
    queryKey: ['/api/tutorials', tutorialId],
    queryFn: async () => {
      const response = await apiRequest(`/api/tutorials/${tutorialId}`, {
        method: 'GET'
      });
      return response;
    },
    enabled: !!user?.id && !!tutorialQuery.data,
  });
  
  return {
    tutorialProgress: tutorialQuery.data as TutorialProgress,
    tutorialDetails: tutorialDetailsQuery.data,
    isLoading: tutorialQuery.isLoading || tutorialDetailsQuery.isLoading,
    updateProgress
  };
}