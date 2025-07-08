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
  showTutorial?: boolean; // Optional for backward compatibility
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

// Define the return type of the useTutorial hook
interface UseTutorialResult {
  tutorialProgress: TutorialProgress;
  tutorialDetails: Tutorial | null;
  isLoading: boolean;
  updateProgress: ReturnType<typeof useMutation<any, Error, { 
    step?: number; 
    completed?: boolean; 
    skipped?: boolean;
    tutorialId?: number;
  }>>;
  onboardingTutorialQuery: ReturnType<typeof useQuery<{id: number} | null, Error>>;
  resolvedTutorialId: number | undefined;
}

export function useTutorial(tutorialId: number | undefined = undefined): UseTutorialResult {
  const { user } = useUser();
  const queryClient = useQueryClient();
  
  // Check if user is a guest (id === -1 or no id at all)
  // Admin users should always be allowed to view tutorials
  const isGuestUser = (!user?.id || user.id === -1) && !user?.isAdmin;
  
  console.log('useTutorial hook user status:', { 
    userId: user?.id, 
    isAdmin: user?.isAdmin,
    isGuestUser,
    tutorialId
  });
  
  // If no tutorialId provided, first fetch the onboarding tutorial
  const onboardingTutorialQuery = useQuery({
    queryKey: ['/api/tutorials/onboarding'],
    queryFn: async () => {
      if (tutorialId) return { id: tutorialId }; // Skip if we already have an ID
      try {
        // Use onboarding endpoint to find an appropriate tutorial
        const response = await apiRequest('/api/tutorials/onboarding');
        console.log("Onboarding lookup disabled - tutorials must be explicitly triggered");
        // Don't automatically look for onboarding tutorials
        // Only use specific tutorials that are triggered based on content
        return null; // No fallback ID - we'll let the backend determine it
      } catch (error) {
        console.error("Error finding onboarding tutorial:", error);
        return null; // No fallback ID - we'll let the backend determine it
      }
    },
    enabled: !tutorialId && !isGuestUser,
  });
  
  // Use the resolved ID
  const resolvedTutorialId = tutorialId || onboardingTutorialQuery.data?.id;
  
  // Get tutorial status
  const tutorialQuery = useQuery({
    queryKey: ['/api/tutorials/status', resolvedTutorialId],
    queryFn: async () => {
      // If we have a specific tutorial ID, use it in the query
      const queryParam = resolvedTutorialId ? `?tutorialId=${resolvedTutorialId}` : '';
      const response = await apiRequest(`/api/tutorials/status${queryParam}`, {
        method: 'GET'
      });
      return response;
    },
    enabled: !isGuestUser, // Only enable for non-guest users
    retry: false,
  });
  
  // Update tutorial progress
  const updateProgress = useMutation({
    mutationFn: async (data: { 
      step?: number; 
      completed?: boolean; 
      skipped?: boolean;
      tutorialId?: number; // Allow explicit tutorial ID in the data
    }) => {
      // If we have a tutorial ID in the data, use it; otherwise use resolvedTutorialId
      const tutorialIdToUse = data.tutorialId || resolvedTutorialId;
      
      // If we still don't have a tutorial ID, let the backend find the onboarding tutorial
      return apiRequest('/api/tutorials/progress', {
        method: 'POST',
        data: {
          // Only include tutorialId in the request if we have one
          ...(tutorialIdToUse && { tutorialId: tutorialIdToUse }),
          // Exclude tutorialId from the data object to avoid duplicating it
          ...Object.fromEntries(Object.entries(data).filter(([key]) => key !== 'tutorialId'))
        }
      });
    },
    onSuccess: () => {
      // Invalidate both the specific tutorial status and the general tutorial status endpoint
      queryClient.invalidateQueries({ 
        queryKey: ['/api/tutorials/status'] 
      });
      
      if (resolvedTutorialId) {
        queryClient.invalidateQueries({ 
          queryKey: ['/api/tutorials/status', resolvedTutorialId] 
        });
      }
    }
  });
  
  // Get tutorial details
  const tutorialDetailsQuery = useQuery({
    queryKey: ['/api/tutorials', resolvedTutorialId],
    queryFn: async () => {
      if (!resolvedTutorialId) {
        // If we don't have a specific tutorial ID but we have tutorial status with a tutorialId
        if (tutorialQuery.data?.tutorialId) {
          const response = await apiRequest(`/api/tutorials/${tutorialQuery.data.tutorialId}`, {
            method: 'GET'
          });
          return response;
        }
        return null;
      }
      
      const response = await apiRequest(`/api/tutorials/${resolvedTutorialId}`, {
        method: 'GET'
      });
      return response;
    },
    // Enable the query if we have either resolvedTutorialId or a tutorialId in the status response
    // Important: Never enable for guest users
    enabled: !isGuestUser && !!tutorialQuery.data && (!!resolvedTutorialId || !!tutorialQuery.data?.tutorialId),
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