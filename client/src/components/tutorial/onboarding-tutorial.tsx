import { useState, useEffect, useTransition, lazy, Suspense } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { apiRequest } from '@/lib/queryClient';
import { useUser } from '@/hooks/use-user';
import { useTutorial } from '@/hooks/use-tutorial';
import { Loader2, ChevronLeft, ChevronRight, XCircle, Fish, Anchor, Compass, MapPin, Users, Lightbulb } from 'lucide-react';

// Default tutorial step illustration
const DefaultIllustration = ({ step, index }: { step: TutorialStep; index: number }) => {
  const icons = [Fish, Compass, MapPin, Anchor, Users, Lightbulb];
  const Icon = icons[index % icons.length];
  
  return (
    <div className="w-full h-40 bg-primary-50 rounded-lg flex items-center justify-center mb-4">
      <div className="w-4/5 text-center">
        <Icon className="text-primary w-12 h-12 mx-auto mb-2" />
        <p className="text-lg font-medium mb-1">{step.title}</p>
      </div>
    </div>
  );
};

// Types for tutorial data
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
}

interface OnboardingTutorialProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  autoStart?: boolean;
  tutorialId?: number;
  onClose?: () => void;
}

export function OnboardingTutorial({
  open: externalOpen,
  onOpenChange,
  autoStart = true,
  tutorialId,
  onClose
}: OnboardingTutorialProps = {}) {
  const [location, setLocation] = useLocation();
  const { user, isLoading: userLoading } = useUser();
  const queryClient = useQueryClient();
  const [internalOpen, setInternalOpen] = useState(autoStart);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const [isPending, startTransition] = useTransition();
  
  // Control the open state based on props or internal state
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = (value: boolean) => {
    if (onOpenChange) {
      onOpenChange(value);
    } else {
      setInternalOpen(value);
    }
    
    // If dialog is being closed and we have an onClose callback, call it
    if (!value && onClose) {
      onClose();
    }
  };
  
  // Skip tutorial in specific routes
  const skipRoutes = ['/login', '/register'];
  const shouldSkipOnRoute = skipRoutes.some(route => location.startsWith(route));

  // Use the updated hook to get the resolved tutorial ID
  const { onboardingTutorialQuery, resolvedTutorialId } = useTutorial(tutorialId);
  
  // Fetch tutorial details with steps using the resolved ID
  const { data: tutorialData, isLoading: tutorialDetailsLoading } = useQuery({
    queryKey: ['/api/tutorials', resolvedTutorialId],
    queryFn: async () => {
      if (!resolvedTutorialId) return null;
      const response = await fetch(`/api/tutorials/${resolvedTutorialId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch tutorial details');
      }
      return response.json() as Promise<Tutorial>;
    },
    enabled: !!resolvedTutorialId && open,
  });

  // Fetch tutorial progress status
  const { data: tutorialStatus, isLoading: tutorialStatusLoading } = useQuery({
    queryKey: ['/api/tutorials/status', resolvedTutorialId],
    queryFn: async () => {
      if (!resolvedTutorialId) return null;
      const response = await apiRequest(`/api/tutorials/status?tutorialId=${resolvedTutorialId}`, {
        method: 'GET'
      });
      return response;
    },
    enabled: !!user?.id && !!resolvedTutorialId && !shouldSkipOnRoute,
    retry: false,
  });

  // Update progress mutation
  const updateStepMutation = useMutation({
    mutationFn: async (step: number) => {
      if (!resolvedTutorialId) return null;
      return apiRequest('/api/tutorials/update-step', {
        method: 'POST',
        data: {
          tutorialId: resolvedTutorialId,
          step
        }
      });
    },
    onSuccess: () => {
      if (resolvedTutorialId) {
        queryClient.invalidateQueries({ queryKey: ['/api/tutorials/status', resolvedTutorialId] });
      }
    }
  });

  // Complete tutorial mutation
  const completeTutorialMutation = useMutation({
    mutationFn: async () => {
      if (!resolvedTutorialId) return null;
      return apiRequest('/api/tutorials/complete', {
        method: 'POST',
        data: {
          tutorialId: resolvedTutorialId
        }
      });
    },
    onSuccess: () => {
      if (resolvedTutorialId) {
        queryClient.invalidateQueries({ queryKey: ['/api/tutorials/status', resolvedTutorialId] });
      }
    }
  });

  // Skip tutorial mutation
  const skipTutorialMutation = useMutation({
    mutationFn: async () => {
      if (!resolvedTutorialId) return null;
      return apiRequest('/api/tutorials/skip', {
        method: 'POST',
        data: {
          tutorialId: resolvedTutorialId
        }
      });
    },
    onSuccess: () => {
      if (resolvedTutorialId) {
        queryClient.invalidateQueries({ queryKey: ['/api/tutorials/status', resolvedTutorialId] });
      }
    }
  });

  useEffect(() => {
    // Handle automatic start for admin preview or normal user flow
    if (externalOpen !== undefined) {
      // This is explicitly controlled by parent (likely admin preview)
      return;
    }
    
    // Check if tutorial is complete in the log
    console.log("Tutorial status:", tutorialStatus);
    
    // Only show tutorial to authenticated users who haven't completed it
    if (
      user?.id && 
      tutorialStatus && 
      tutorialStatus.hasOwnProperty('completed') && 
      !tutorialStatus.completed && 
      !tutorialStatus.skipped &&
      !shouldSkipOnRoute && 
      !skipped &&
      tutorialStatus.showTutorial
    ) {
      setOpen(true);
      // If we have a current step from the status, use it
      if (tutorialStatus.currentStep) {
        setCurrentStepIndex(parseInt(tutorialStatus.currentStep) || 0);
      }
    } else if (!externalOpen) {
      setOpen(false);
    }
  }, [user, tutorialStatus, shouldSkipOnRoute, skipped, externalOpen]);

  // Get sorted steps
  const steps = tutorialData?.steps?.sort((a, b) => a.order - b.order) || [];
  
  // Handle next step
  const handleNext = () => {
    if (!steps.length) return;
    
    startTransition(() => {
      const nextStepIndex = currentStepIndex + 1;
      const currentStepId = steps[currentStepIndex]?.id;
      const nextStepId = steps[nextStepIndex]?.id;
      
      // If it's the last step, mark as completed and close
      if (nextStepIndex >= steps.length) {
        completeTutorialMutation.mutate();
        setOpen(false);
        return;
      }
      
      // Otherwise, move to the next step
      setCurrentStepIndex(nextStepIndex);
      
      // Update progress in the backend with the step ID
      if (nextStepId) {
        updateStepMutation.mutate(nextStepId);
      }
    });
  };

  // Handle previous step
  const handlePrevious = () => {
    if (!steps.length) return;
    
    startTransition(() => {
      const prevStepIndex = Math.max(0, currentStepIndex - 1);
      const prevStepId = steps[prevStepIndex]?.id;
      
      setCurrentStepIndex(prevStepIndex);
      
      if (prevStepId) {
        updateStepMutation.mutate(prevStepId);
      }
    });
  };

  // Handle skip
  const handleSkip = () => {
    // Only allow skipping if the tutorial is configured to be skippable
    if (tutorialData?.skippable !== false) {
      startTransition(() => {
        setSkipped(true);
        setOpen(false);
        skipTutorialMutation.mutate();
      });
    }
  };

  const isLoading = userLoading || tutorialDetailsLoading || tutorialStatusLoading;
  
  // Determine if we can show the skip button
  const canSkip = tutorialData?.skippable !== false;
  
  // Get the current step data
  const currentStep = steps[currentStepIndex];

  if (isLoading || shouldSkipOnRoute || !steps.length) {
    // If in admin preview mode, show loading state
    if (externalOpen) {
      return (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <div className="py-8 flex justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          </DialogContent>
        </Dialog>
      );
    }
    return null;
  }

  // Create a tutorial step description for accessibility 
  const tutorialDescription = `${currentStep?.title || tutorialData?.title || "Tutorial"} - Step ${currentStepIndex + 1} of ${steps.length}`;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[500px]" aria-describedby="tutorial-description">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {currentStep?.title || tutorialData?.title || "Tutorial"}
          </DialogTitle>
          <DialogDescription id="tutorial-description">
            Step {currentStepIndex + 1} of {steps.length}
          </DialogDescription>
        </DialogHeader>
        
        <Suspense fallback={<div className="py-8 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
          <div className="py-4">
            {currentStep && (
              <DefaultIllustration step={currentStep} index={currentStepIndex} />
            )}
            
            <p className="text-sm text-gray-700">{currentStep?.content}</p>
            
            {currentStep?.stepReward > 0 && (
              <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-md p-3 text-sm flex items-center">
                <div className="mr-2 text-yellow-500">💰</div>
                <span>Complete this step to earn <strong>{currentStep.stepReward} Bass Coins</strong></span>
              </div>
            )}
            
            <div className="mt-6">
              <Progress value={((currentStepIndex + 1) / steps.length) * 100} className="h-2" />
            </div>
          </div>
        </Suspense>
        
        <DialogFooter className="flex justify-between items-center">
          <div>
            {canSkip && (
              <Button 
                variant="ghost" 
                onClick={handleSkip}
                className="text-gray-500"
                disabled={isPending || skipTutorialMutation.isPending}
              >
                Skip Tutorial
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            {currentStepIndex > 0 && (
              <Button 
                variant="outline" 
                onClick={handlePrevious}
                disabled={isPending || updateStepMutation.isPending}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
            )}
            <Button 
              onClick={handleNext}
              disabled={isPending || updateStepMutation.isPending || completeTutorialMutation.isPending}
            >
              {isPending || updateStepMutation.isPending || completeTutorialMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                  {currentStepIndex === steps.length - 1 ? 'Finishing...' : 'Saving...'}
                </>
              ) : (
                <>
                  {currentStepIndex === steps.length - 1 ? 'Finish' : 'Next'}
                  {currentStepIndex < steps.length - 1 && <ChevronRight className="w-4 h-4 ml-1" />}
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}