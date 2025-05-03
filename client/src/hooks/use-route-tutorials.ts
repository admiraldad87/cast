import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { apiRequest } from '@/lib/queryClient';
import { useUser } from './use-user';

interface TutorialStep {
  id: number;
  tutorialId: number;
  title: string;
  content: string;
  stepType: string;
  stepReward: number;
  order: number;
  createdAt: string;
  updatedAt: string;
}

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
  steps?: TutorialStep[];
  progress?: {
    currentStep: number;
    completed: boolean;
    skipped: boolean;
  } | null;
  shouldAutoStart: boolean;
}

interface RouteTutorialsResult {
  tutorials: Tutorial[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

/**
 * Hook to fetch tutorials that should be triggered on the current route
 */
export function useRouteTutorials(): RouteTutorialsResult {
  const [location] = useLocation();
  const { user, isLoading: userLoading } = useUser();
  
  // Check if user is a guest (id === -1 or no id at all)
  const isGuestUser = !user?.id || user.id === -1;

  const {
    data,
    isLoading: tutorialsLoading,
    error,
    refetch
  } = useQuery({
    queryKey: ['/api/tutorials/by-route', location],
    queryFn: async () => {
      // Never query tutorials for guest users
      if (isGuestUser) {
        console.log("Tutorial query skipped - user is a guest");
        return { tutorials: [] };
      }
      
      return apiRequest(`/api/tutorials/by-route?route=${encodeURIComponent(location)}`, {
        method: 'GET'
      });
    },
    // Only enable the query for authenticated non-guest users
    enabled: !isGuestUser && !userLoading,
    staleTime: 60000, // Cache for 1 minute
    refetchOnWindowFocus: false // Don't refetch when window gains focus
  });
  
  return {
    tutorials: data?.tutorials || [],
    isLoading: userLoading || tutorialsLoading,
    error: error || null,
    refetch
  };
}