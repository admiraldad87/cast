import React, { useState, useEffect, useTransition, lazy, Suspense, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
// We don't need the Dialog components from shadcn anymore since we're building our own
import { useTutorialDialog } from './tutorial-dialog-provider';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { apiRequest } from '@/lib/queryClient';
import { useUser } from '@/hooks/use-user';
import { useTutorial } from '@/hooks/use-tutorial';
import { Loader2, ChevronLeft, ChevronRight, XCircle, Fish, Anchor, Compass, MapPin, Users, Lightbulb } from 'lucide-react';
import { TutorialCompletionAnimation } from "./tutorial-completion-animation";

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
  // ⭐ IMPORTANT: All hooks must be defined before any conditional returns ⭐
  
  // Basic state and hooks
  const [location] = useLocation();
  const { user, isLoading: userLoading } = useUser();
  
  // Immediately check if user is a guest (id === -1 or no id)
  // Admin users should always be allowed to see tutorials
  const isGuestUser = (!user?.id || user.id === -1) && !user?.isAdmin;
  
  console.log('OnboardingTutorial user status:', { 
    userId: user?.id, 
    isAdmin: user?.isAdmin,
    isGuestUser,
    tutorialId
  });
  
  const queryClient = useQueryClient();
  const [internalOpen, setInternalOpen] = useState(autoStart && !isGuestUser);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [showCompletionAnimation, setShowCompletionAnimation] = useState(false);
  const [totalReward, setTotalReward] = useState(0);
  const [isAwarding, setIsAwarding] = useState(false);
  
  // Skip tutorial in specific routes
  const skipRoutes = ['/login', '/register'];
  const shouldSkipOnRoute = skipRoutes.some(route => location.startsWith(route));

  // The tutorial hook provides all necessary tutorial data and functions
  const { 
    tutorialDetails, 
    tutorialProgress, 
    isLoading: tutorialApiLoading,
    updateProgress,
    onboardingTutorialQuery, 
    resolvedTutorialId 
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
      // This additional onSuccess handler ensures we update the UI
      // even if we don't use the callback in mutate()
      console.log('Tutorial marked as completed in the backend');
      
      // Ensure query cache is updated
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
    },
    onError: (error) => {
      console.error('Error completing tutorial:', error);
    }
  });

  const skipTutorialMutation = useMutation({
    mutationFn: async () => {
      return updateProgress.mutateAsync({ skipped: true });
    }
  });

  // Process data after hooks are defined
  const tutorialData = tutorialDetails as Tutorial | null;
  const tutorialStatus = tutorialProgress;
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
    
    // Check the role requirement
    const requiredRole = tutorialData.requiredRole || 'user';
    
    // For creator-level tutorials, check if user is a creator
    if (requiredRole === 'creator') {
      // Cast to any to access potential properties 
      const userAny = user as any;
      
      // Check using all possible creator flags that may be present in the system
      const isCreator = 
        // Check if user is marked as a creator directly
        userAny.isCreator === true || 
        // Check if user has hasCreatorProfile flag
        userAny.hasCreatorProfile === true ||
        // Check if user has 'creator' role in array format
        (Array.isArray(userAny.roles) && userAny.roles.includes('creator')) ||
        // Check if user has 'creator' in roles object with includes method
        (userAny.roles && 
         typeof userAny.roles === 'object' && 
         'includes' in userAny.roles && 
         userAny.roles.includes('creator'));
      
      return isCreator;
    }
    
    // For admin-level tutorials, only admins can view (already checked above)
    if (requiredRole === 'admin') {
      return false; // Only admins can view, and we already checked for admin above
    }
    
    // For user-level tutorials, any logged-in user can view
    return true;
  };
  
  console.log('Tutorial role check:', { 
    tutorialId: tutorialData?.id,
    requiredRole: tutorialData?.requiredRole, 
    userIsAdmin: user?.isAdmin,
    userIsCreator: (user as any)?.isCreator,
    userRoles: (user as any)?.roles,
    hasRequiredRole: hasRequiredRole()
  });
  
  const shouldShow = !isLoading 
    && tutorialData 
    && steps.length > 0 
    && !shouldSkipOnRoute 
    && hasRequiredRole();
  
  // Add debug logging to help diagnose tutorial display issues
  useEffect(() => {
    if (!shouldShow) {
      if (isLoading) {
        console.log("Tutorial not showing: Still loading data");
      } else if (!tutorialData) {
        console.log("Tutorial not showing: No tutorial data available");
      } else if (steps.length === 0) {
        console.log("Tutorial not showing: No steps found in tutorial");
      } else if (shouldSkipOnRoute) {
        console.log("Tutorial not showing: On a route where tutorials are skipped");
      } else if (!user?.id || user.id === -1) {
        console.log("Tutorial not showing: User is a guest (not logged in)");
      } else {
        // User is logged in but still can't see the tutorial - check for role issues
        const requiredRole = tutorialData?.requiredRole || 'user';
        // Skip type checking for debugging purposes
        const userAny = user as any;
        console.log(`Tutorial not showing: User lacks required role (${requiredRole})`, {
          requiredRole,
          isAdmin: user?.isAdmin,
          isCreator: 
            userAny?.isCreator === true || 
            userAny?.hasCreatorProfile === true || 
            (Array.isArray(userAny?.roles) && userAny?.roles.includes('creator')) ||
            (userAny?.roles && 
             typeof userAny?.roles === 'object' && 
             'includes' in userAny?.roles && 
             userAny?.roles.includes('creator'))
        });
      }
    }
  }, [isLoading, tutorialData, steps.length, shouldSkipOnRoute, shouldShow, user]);
  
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
      const reward = tutorialData.steps.reduce((total, step) => total + (parseFloat(step.stepReward.toString()) || 0), 0);
      setTotalReward(reward);
    }
  }, [tutorialData?.steps]);

  // Handle event callbacks
  const handleNext = useCallback(() => {
    if (!steps.length) return;
    
    startTransition(() => {
      const nextStepIndex = currentStepIndex + 1;
      const nextStepId = steps[nextStepIndex]?.id;
      
      // If it's the last step, mark as completed and show animation
      if (nextStepIndex >= steps.length) {
        console.log('On final step of tutorial - completing...');
        
        // For authenticated users, call the API endpoint first
        if (user?.id && user.id !== -1) {
          console.log('Completing tutorial for authenticated user:', user.id);
          setIsAwarding(true);
          
          try {
            completeTutorialMutation.mutate(undefined, {
              onSuccess: () => {
                console.log('Tutorial API completion successful');
                
                // Force refresh bass coins balance with maximum aggressiveness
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
                
                queryClient.invalidateQueries({ 
                  queryKey: ["/api/user/stats"],
                  exact: true,
                  refetchType: 'all'
                });
                
                // Force immediate refetches
                queryClient.refetchQueries({ 
                  queryKey: ["/api/user/bass-coins"],
                  exact: true
                });
                
                queryClient.refetchQueries({ 
                  queryKey: ["/api/user"],
                  exact: true
                });
                
                console.log('Show completion animation triggered after API completion');
                // Show the completion animation
                setTimeout(() => {
                  setIsAwarding(false);
                  setShowCompletionAnimation(true);
                }, 100);
              },
              onError: (error) => {
                console.error('Failed to complete tutorial:', error);
                // Make sure to reset the awarding state
                setIsAwarding(false);
                // Still show animation even if API fails
                setShowCompletionAnimation(true);
              }
            });
          } catch (error) {
            console.error('Exception in completeTutorialMutation:', error);
            // Make sure to reset the awarding state
            setIsAwarding(false);
            // Fallback if mutation throws
            setShowCompletionAnimation(true);
          }
        } else {
          console.log('Guest user completed the tutorial - no server update needed');
          // For guests, just show animation without API call
          setShowCompletionAnimation(true);
        }
        return;
      }
      
      // Otherwise, move to the next step
      console.log(`Moving to tutorial step ${nextStepIndex + 1} of ${steps.length}`);
      setCurrentStepIndex(nextStepIndex);
      
      // Update progress in the backend with the step ID for authenticated users only
      if (nextStepId && user?.id && user.id !== -1) {
        updateStepMutation.mutate(nextStepId);
      }
    });
  }, [steps, currentStepIndex, completeTutorialMutation, updateStepMutation, user, queryClient]);

  const handlePrevious = useCallback(() => {
    if (!steps.length) return;
    
    startTransition(() => {
      const prevStepIndex = Math.max(0, currentStepIndex - 1);
      const prevStepId = steps[prevStepIndex]?.id;
      
      setCurrentStepIndex(prevStepIndex);
      
      // Only update for authenticated users
      if (prevStepId && user?.id && user.id !== -1) {
        updateStepMutation.mutate(prevStepId);
      }
    });
  }, [steps, currentStepIndex, updateStepMutation, user]);

  const handleSkip = useCallback(() => {
    if (tutorialData?.skippable !== false) {
      startTransition(() => {
        setSkipped(true);
        setOpen(false);
        
        // Only call the API if a logged-in user
        if (user?.id && user.id !== -1) {
          skipTutorialMutation.mutate();
        } else {
          console.log('Guest user skipped the tutorial - no server update needed');
        }
      });
    }
  }, [tutorialData, setOpen, skipTutorialMutation, user]);

  // Set up tutorial auto-opening effect
  useEffect(() => {
    console.log("Auto-opening effect triggered. External open:", externalOpen, "User:", !!user);
    
    // Handle automatic start for admin preview or normal user flow
    if (externalOpen !== undefined) {
      // This is explicitly controlled by parent (likely admin preview)
      console.log("Skipping auto-open logic - using external control");
      return;
    }
    
    // Only show tutorial to authenticated users (not guests) who haven't completed it
    // Admin users are always allowed to see tutorials
    if (
      ((user?.id && user.id !== -1) || user?.isAdmin) && // Allow admins to see tutorials
      tutorialStatus && 
      tutorialStatus.hasOwnProperty('completed') && 
      !tutorialStatus.completed && 
      !tutorialStatus.skipped &&
      !shouldSkipOnRoute && 
      !skipped &&
      // If showTutorial isn't explicitly set to false (for backward compatibility)
      tutorialStatus.showTutorial !== false
    ) {
      console.log("Auto-opening tutorial - all conditions met");
      setOpen(true);
      // If we have a current step from the status, use it
      if (tutorialStatus.currentStep) {
        const newIndex = typeof tutorialStatus.currentStep === 'string' 
          ? parseInt(tutorialStatus.currentStep) || 0
          : tutorialStatus.currentStep || 0;
        console.log("Setting current step index to:", newIndex);
        setCurrentStepIndex(newIndex);
      }
    } else {
      console.log("Not auto-opening tutorial - conditions not met:", {
        hasValidUser: ((user?.id && user.id !== -1) || user?.isAdmin),
        hasTutorialStatus: !!tutorialStatus,
        notCompleted: tutorialStatus?.completed === false,
        notSkipped: tutorialStatus?.skipped === false,
        shouldShowOnRoute: !shouldSkipOnRoute,
        notManuallySkipped: !skipped,
        showTutorialFlag: tutorialStatus?.showTutorial !== false
      });
      
      // Only close if not externally controlled
      if (externalOpen === undefined) {
        console.log("Closing dialog - not externally controlled and conditions not met");
        setOpen(false);
      }
    }
  }, [user, tutorialStatus, shouldSkipOnRoute, skipped, externalOpen, setOpen]);

  // Log for debugging when tutorial is not shown
  useEffect(() => {
    if (!tutorialApiLoading && !tutorialData) {
      console.log("No tutorial data available, not showing tutorial");
    }
  }, [tutorialApiLoading, tutorialData]);

  // Determine what to show - we'll generate the dialog content ourselves
  let dialogContent: React.ReactNode = null;
  
  // Special case: If open isn't true then don't even render the dialog
  // This is crucial to prevent the backdrop from showing when dialog should be closed
  if (!open) {
    console.log("Dialog is not open at all, returning null");
    return null;
  }

  // Case 1: Loading state
  if (isLoading) {
    console.log("Showing tutorial loading screen");
    dialogContent = (
      <>
        <div className="mb-6">
          <h2 className="text-xl font-semibold">Loading Tutorial</h2>
          <p className="text-sm text-gray-500" id="loading-description">
            Please wait while the tutorial content loads...
          </p>
        </div>
        <div className="py-8 flex justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </>
    );
  } 
  // Case 2: Admin preview when tutorial shouldn't show
  else if (!shouldShow && externalOpen) {
    console.log("Admin preview mode");
    dialogContent = (
      <>
        <div className="mb-6">
          <h2 className="text-xl font-semibold">Tutorial Preview</h2>
          <p className="text-sm text-gray-500" id="preview-description">
            Loading tutorial content...
          </p>
        </div>
        <div className="py-8 flex justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </>
    );
  } 
  // Case 3: Tutorial shouldn't show at all
  else if (!shouldShow) {
    console.log("Tutorial shouldn't show at all (shouldShow is false), returning null");
    // Don't show any dialog
    return null;
  }

  // Create accessibility description
  const tutorialDescription = `${currentStep?.title || tutorialData?.title || "Tutorial"} - Step ${currentStepIndex + 1} of ${steps.length}`;

  // Case 4: Normal tutorial content (when not loading and should show)
  if (!isLoading && shouldShow && !dialogContent) {
    dialogContent = (
      <div className="relative">
        {isAwarding && (
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm font-medium">Awarding your Bass Coins...</p>
            </div>
          </div>
        )}
        
        <div className="mb-6">
          <h2 className="text-xl font-semibold">
            {currentStep?.title || tutorialData?.title || "Tutorial"}
          </h2>
          <p className="text-sm text-gray-500" id="tutorial-description">
            Step {currentStepIndex + 1} of {steps.length}
          </p>
        </div>
        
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
        
        <div className="mt-6 flex justify-between items-center">
          <div>
            {canSkip && (
              <Button 
                variant="ghost" 
                onClick={handleSkip}
                className="text-gray-500"
                disabled={isPending || skipTutorialMutation.isPending || showCompletionAnimation}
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
                disabled={isPending || updateStepMutation.isPending || showCompletionAnimation}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
            )}
            <Button 
              onClick={handleNext}
              disabled={
                isPending || 
                updateStepMutation.isPending || 
                completeTutorialMutation.isPending || 
                showCompletionAnimation
              }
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
        </div>
      </div>
    );
  }

  // We'll use createPortal to ensure our dialog is properly rendered
  // in the DOM hierarchy outside of our component tree
  const renderDialog = () => {
    if (!open) return null;
    
    // Generate a completely unique key for this dialog to prevent any stale state issues
    // This ensures React treats it as a completely new component on each render
    const dialogKey = `tutorial-dialog-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    
    return createPortal(
      <div 
        className="tutorial-dialog-container"
        key={dialogKey}
        role="dialog"
        aria-modal="true"
        style={{ position: 'fixed', zIndex: 9999, inset: 0 }}
      >
        {/* Backdrop */}
        <div 
          className="fixed inset-0 bg-background/80 backdrop-blur-sm transition-opacity animate-in fade-in" 
          onClick={() => {
            if (!showCompletionAnimation) {
              console.log("Closing tutorial dialog from backdrop click");
              setOpen(false);
            } else {
              console.log("Ignoring backdrop click during animation");
            }
          }}
          data-testid="dialog-backdrop"
        />
        
        {/* Dialog Content */}
        <div 
          className="fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 animate-in fade-in-90 slide-in-from-bottom-10 sm:rounded-lg md:w-full"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close button */}
          {canSkip && (
            <button
              className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none"
              onClick={() => {
                if (!showCompletionAnimation) {
                  console.log("Closing tutorial dialog from X button");
                  setOpen(false);
                }
              }}
              disabled={showCompletionAnimation}
            >
              <XCircle className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </button>
          )}
          
          {/* Actual dialog content from generateDialogContent */}
          {dialogContent}
        </div>
      </div>,
      document.body
    );
  };

  // Handle completion, with clear logging
  const handleCompletionFinished = () => {
    console.log("Tutorial completion animation finished");
    setShowCompletionAnimation(false);
    
    // First close the dialog to prevent backdrop issues
    setOpen(false);
    
    // Clean up the DOM completely to avoid any ghost elements
    const dialogElements = document.querySelectorAll('.tutorial-dialog-container');
    dialogElements.forEach(element => {
      console.log("Removing tutorial dialog element from DOM");
      element.remove();
    });
    
    // Force refresh bass coins balance and user data
    console.log("Invalidating user data queries");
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
    
    queryClient.invalidateQueries({ 
      queryKey: ["/api/user/stats"],
      exact: true,
      refetchType: 'all'
    });
    
    // Force a refetch of the user data to ensure we have fresh data
    console.log("Refetching user data");
    queryClient.refetchQueries({ queryKey: ["/api/user/bass-coins"] });
    queryClient.refetchQueries({ queryKey: ["/api/user"] });
    
    console.log("Tutorial completed! Refreshing bass coins balance data.");
  };
  
  // Render both the dialog and animation
  return (
    <>
      {/* Tutorial Completion Animation */}
      <TutorialCompletionAnimation 
        show={showCompletionAnimation} 
        rewardAmount={totalReward}
        onComplete={handleCompletionFinished}
      />
      
      {/* Dialog */}
      {renderDialog()}
    </>
  );
}