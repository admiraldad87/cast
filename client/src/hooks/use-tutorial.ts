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

// Interface for the tutorial data returned from the API
interface Tutorial {
  id: number;
  title: string;
  description: string | null;
  icon: string | null;
  totalReward: number;
  requiredRole: string;
  status: 'draft' | 'published' | 'archived';
  isOnboarding: boolean;
  autoStart: boolean;
  skippable: boolean;
  triggerPage: string | null;
  createdAt: string;
  updatedAt: string;
}

export function useTutorial(tutorialId: number | undefined = undefined) {
  const { user } = useUser();
  const queryClient = useQueryClient();
  
  // If no tutorialId provided, first fetch the onboarding tutorial
  const onboardingTutorialQuery = useQuery({
    queryKey: ['/api/tutorials/onboarding'],
    queryFn: async () => {
      if (tutorialId) return { id: tutorialId }; // Skip if we already have an ID
      try {
        const response = await apiRequest('/api/tutorials/list');
        if (Array.isArray(response)) {
          // Find the tutorial marked as onboarding
          const onboardingTutorial = response.find(t => t.isOnboarding === true);
          if (onboardingTutorial) {
            console.log("Found onboarding tutorial:", onboardingTutorial.id);
            return { id: onboardingTutorial.id };
          }
          console.log("No onboarding tutorial found, using first tutorial");
          return response[0] ? { id: response[0].id } : { id: 1 };
        }
        return { id: 1 }; // Fallback
      } catch (error) {
        console.error("Error finding onboarding tutorial:", error);
        return { id: 1 }; // Fallback
      }
    },
    enabled: !tutorialId && !!user?.id,
  });
  
  // Use the resolved ID
  const resolvedTutorialId = tutorialId || onboardingTutorialQuery.data?.id || 1;
  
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
    updateProgress,
    // Add these properties for use in OnboardingTutorial component
    onboardingTutorialQuery,
    resolvedTutorialId
  };
}