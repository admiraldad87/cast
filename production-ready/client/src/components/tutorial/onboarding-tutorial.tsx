import React, { useState, useEffect, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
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
import { useUser } from '@/hooks/use-user';
import { useTutorial } from '@/hooks/use-tutorial';
import { Loader2, ChevronLeft, ChevronRight, Fish } from 'lucide-react';
import { TutorialCompletionAnimation } from "./tutorial-completion-animation";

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
  // Basic state and hooks
  const [location] = useLocation();
  const { user, isLoading: userLoading } = useUser();
  const queryClient = useQueryClient();
  
  // State management
  const [internalOpen, setInternalOpen] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [showCompletionAnimation, setShowCompletionAnimation] = useState(false);
  const [isAwarding, setIsAwarding] = useState(false);
  const [totalReward, setTotalReward] = useState(0);
  
  // Skip tutorial in specific routes
  const skipRoutes = ['/login', '/register'];
  const shouldSkipOnRoute = skipRoutes.some(route => location.startsWith(route));

  // The tutorial hook provides all necessary tutorial data and functions
  const { 
    tutorialDetails, 
    tutorialProgress, 
    isLoading: tutorialApiLoading,
    updateProgress,
  } = useTutorial(tutorialId);
  
  // Create wrapper mutations for better UX feedback
  const updateStepMutation = useMutation({
    mutationFn: async (step: number) => {
      return updateProgress.mutateAsync({ step });
    }
  });

  const completeTutorialMutation = useMutation({
    mutationFn: async () => {
      return updateProgress.mutateAsync({ completed: true });
    },
    onSuccess: () => {
      // Ensure query cache is updated
      queryClient.invalidateQueries({ 
        queryKey: ["/api/user/bass-coins"],
        exact: true,
      });
      
      queryClient.invalidateQueries({ 
        queryKey: ["/api/user"],
        exact: true,
      });
    }
  });

  const skipTutorialMutation = useMutation({
    mutationFn: async () => {
      return updateProgress.mutateAsync({ skipped: true });
    }
  });

  // Process data after hooks are defined
  const tutorialData = tutorialDetails as Tutorial | null;
  const isLoading = userLoading || tutorialApiLoading;
  const steps = tutorialData?.steps?.sort((a, b) => a.order - b.order) || [];
  const currentStep = steps[currentStepIndex];
  const canSkip = tutorialData?.skippable !== false;
  
  // Function to check if user has appropriate role to view the tutorial
  const hasRequiredRole = () => {
    if (!user || !tutorialData) return false;
    
    // Guest users cannot view any tutorials
    if (user.id === -1) return false;
    
    // Admin users can view any tutorial
    if (user.isAdmin) return true;
    
    // For normal users
    return true;
  };
  
  const shouldShow = !isLoading 
    && tutorialData 
    && steps.length > 0 
    && !shouldSkipOnRoute 
    && hasRequiredRole();
  
  // Open state management
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = useCallback(
    (value: boolean) => {
      if (onOpenChange) {
        onOpenChange(value);
      } else {
        setInternalOpen(value);
      }
      
      // If dialog is being closed and we have an onClose callback, call it
      if (!value && onClose) {
        onClose();
      }
    }, 
    [onOpenChange, onClose]
  );

  // Calculate total tutorial reward
  useEffect(() => {
    if (tutorialData?.steps) {
      const reward = tutorialData.steps.reduce(
        (total, step) => total + (parseFloat(step.stepReward.toString()) || 0), 
        0
      );
      setTotalReward(reward);
    }
  }, [tutorialData?.steps]);

  // Handle next button click
  const handleNext = () => {
    if (!steps.length) return;
    
    const nextStepIndex = currentStepIndex + 1;
    
    // If this is the last step, complete the tutorial
    if (nextStepIndex >= steps.length) {
      // Mark as completed for authenticated users
      if (user?.id && user.id !== -1) {
        setIsAwarding(true);
        
        // First, force an explicit refresh of the user's bass coins balance
        // to ensure we have the latest value
        fetch("/api/user/bass-coins")
          .then(response => response.json())
          .then(data => console.log("Current Bass Coins balance:", data.balance))
          .catch(err => console.error("Error fetching current balance:", err));
        
        // Then complete the tutorial to earn the coins
        completeTutorialMutation.mutate(undefined, {
          onSuccess: () => {
            console.log("Tutorial completed successfully");
            
            // Invalidate queries to update bass coins with refetchType: 'all'
            queryClient.invalidateQueries({ 
              queryKey: ["/api/user/bass-coins"],
              exact: true,
              refetchType: 'all'
            });
            
            queryClient.invalidateQueries({ 
              queryKey: ["/api/user"],
              exact: true,
              refetchType: 'all'
            });
            
            // Explicitly force a refetch of bass coins
            queryClient.refetchQueries({ 
              queryKey: ["/api/user/bass-coins"]
            });
            
            // Show a moderate loading time before showing the animation
            // This gives the API time to process the bass coins award
            setTimeout(() => {
              setIsAwarding(false);
              setShowCompletionAnimation(true);
            }, 1500); // 1.5 seconds loading time for better UX
          },
          onError: (error) => {
            console.error("Error completing tutorial:", error);
            // Even if there's an error, still show completion with same timing
            setTimeout(() => {
              setIsAwarding(false);
              setShowCompletionAnimation(true);
            }, 1500);
          }
        });
      } else {
        // For guest users, just show animation
        setShowCompletionAnimation(true);
      }
      return;
    }
    
    // Otherwise, move to the next step
    setCurrentStepIndex(nextStepIndex);
    
    // Update progress in the backend for authenticated users
    if (user?.id && user.id !== -1) {
      const nextStepId = steps[nextStepIndex]?.id;
      if (nextStepId) {
        updateStepMutation.mutate(nextStepId);
      }
    }
  };

  // Handle previous button click 
  const handlePrevious = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
    }
  };

  // Handle skip button click
  const handleSkip = () => {
    if (canSkip) {
      // Close the dialog
      setOpen(false);
      
      // Mark as skipped for authenticated users
      if (user?.id && user.id !== -1) {
        skipTutorialMutation.mutate();
      }
    }
  };

  // Handle completion of animation
  const handleCompletionFinished = () => {
    console.log("Animation complete, closing dialog");
    setShowCompletionAnimation(false);
    
    // Force close the dialog immediately
    setOpen(false);
    
    // Clear any possible stuck states
    setTimeout(() => {
      setIsAwarding(false);
    }, 100);
    
    // Update queries to refresh bass coins
    queryClient.invalidateQueries({ 
      queryKey: ["/api/user/bass-coins"],
      exact: true,
      refetchType: 'all'
    });
    
    queryClient.invalidateQueries({ 
      queryKey: ["/api/user"],
      exact: true,
      refetchType: 'all'
    });
  };

  // Clean up state when component unmounts
  useEffect(() => {
    return () => {
      // Clean up all states when component unmounts
      setShowCompletionAnimation(false);
      setIsAwarding(false);
      
      console.log("Tutorial component unmounting, cleaning up states");
    };
  }, []);

  // Auto-start tutorial if conditions met
  useEffect(() => {
    // Skip if external control is present
    if (externalOpen !== undefined) {
      return;
    }
    
    // Auto-start for users who haven't completed it
    if (
      autoStart && 
      shouldShow &&
      tutorialProgress && 
      !tutorialProgress.completed && 
      !tutorialProgress.skipped
    ) {
      setOpen(true);
      
      // If we have a current step from backend, use it
      if (tutorialProgress.currentStep) {
        const stepIndex = typeof tutorialProgress.currentStep === 'string'
          ? parseInt(tutorialProgress.currentStep) || 0
          : tutorialProgress.currentStep || 0;
        setCurrentStepIndex(stepIndex);
      }
    }
  }, [
    autoStart,
    externalOpen,
    shouldShow,
    tutorialProgress,
    setOpen
  ]);

  // Don't render if shouldn't be shown
  if (!open || (!shouldShow && !externalOpen)) {
    return null;
  }

  // Simple step illustration
  const renderIllustration = () => {
    return (
      <div className="w-full h-40 bg-primary-50 rounded-lg flex items-center justify-center mb-4">
        <div className="w-4/5 text-center">
          <Fish className="text-primary w-12 h-12 mx-auto mb-2" />
          <p className="text-lg font-medium mb-1">{currentStep?.title}</p>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Main Tutorial Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[500px]">
          {isLoading ? (
            <>
              <DialogHeader>
                <DialogTitle>Loading Tutorial</DialogTitle>
                <DialogDescription>
                  Please wait while the tutorial content loads...
                </DialogDescription>
              </DialogHeader>
              <div className="py-8 flex justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            </>
          ) : (
            <>
              {/* Loading indicator for bass coins */}
              {isAwarding && (
                <div className="absolute inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center">
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-sm font-medium">Awarding your Bass Coins...</p>
                  </div>
                </div>
              )}
            
              <DialogHeader>
                <DialogTitle>
                  {currentStep?.title || tutorialData?.title || "Tutorial"}
                </DialogTitle>
                <DialogDescription>
                  Step {currentStepIndex + 1} of {steps.length}
                </DialogDescription>
              </DialogHeader>
              
              <div className="py-4">
                {/* Step illustration */}
                {currentStep && renderIllustration()}
                
                {/* Step content */}
                <p className="text-sm text-gray-700">{currentStep?.content}</p>
                
                {/* Reward info */}
                {currentStep?.stepReward > 0 && (
                  <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-md p-3 text-sm flex items-center">
                    <div className="mr-2 text-yellow-500">💰</div>
                    <span>Complete this step to earn <strong>{currentStep.stepReward} Bass Coins</strong></span>
                  </div>
                )}
                
                {/* Progress indicator */}
                <div className="mt-6">
                  <Progress 
                    value={((currentStepIndex + 1) / steps.length) * 100}
                    className="h-2"
                  />
                </div>
              </div>
              
              <DialogFooter className="flex justify-between items-center">
                <div>
                  {canSkip && (
                    <Button 
                      variant="ghost"
                      onClick={handleSkip}
                      className="text-gray-500"
                      disabled={isAwarding}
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
                      disabled={updateStepMutation.isPending || isAwarding}
                    >
                      <ChevronLeft className="w-4 h-4 mr-1" />
                      Previous
                    </Button>
                  )}
                  <Button 
                    onClick={handleNext}
                    disabled={
                      updateStepMutation.isPending || 
                      completeTutorialMutation.isPending ||
                      isAwarding
                    }
                  >
                    {updateStepMutation.isPending || completeTutorialMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                        {currentStepIndex === steps.length - 1 ? 'Finishing...' : 'Next...'}
                      </>
                    ) : (
                      <>
                        {currentStepIndex === steps.length - 1 ? 'Finish' : 'Next'}
                        {currentStepIndex < steps.length - 1 && (
                          <ChevronRight className="w-4 h-4 ml-1" />
                        )}
                      </>
                    )}
                  </Button>
                </div>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
      
      {/* Tutorial Completion Animation */}
      <TutorialCompletionAnimation 
        show={showCompletionAnimation} 
        rewardAmount={totalReward}
        onComplete={handleCompletionFinished}
      />
    </>
  );
}