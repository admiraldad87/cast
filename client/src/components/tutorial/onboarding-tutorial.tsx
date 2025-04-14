import { useState, useEffect } from 'react';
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
import { Loader2, ChevronLeft, ChevronRight, XCircle, Fish, Anchor, Compass, MapPin, Users } from 'lucide-react';

// Tutorial step illustrations
const TutorialIllustration = ({ stepIndex }: { stepIndex: number }) => {
  // Different illustration for each step
  const illustrations = [
    <div className="w-full h-40 bg-primary-50 rounded-lg flex items-center justify-center mb-4">
      <Fish className="text-primary w-16 h-16" />
      <span className="ml-4 text-xl font-semibold">Welcome to Creek Scout!</span>
    </div>,
    <div className="w-full h-40 bg-primary-50 rounded-lg flex flex-col items-center justify-center mb-4">
      <Compass className="text-primary w-12 h-12 mb-2" />
      <div className="grid grid-cols-3 gap-4 w-4/5">
        <div className="bg-white p-2 rounded shadow text-center">
          <MapPin className="w-6 h-6 mx-auto text-primary" />
          <p className="text-xs mt-1">Explore Creeks</p>
        </div>
        <div className="bg-white p-2 rounded shadow text-center">
          <Anchor className="w-6 h-6 mx-auto text-primary" />
          <p className="text-xs mt-1">Latest Casts</p>
        </div>
        <div className="bg-white p-2 rounded shadow text-center">
          <Users className="w-6 h-6 mx-auto text-primary" />
          <p className="text-xs mt-1">Community</p>
        </div>
      </div>
    </div>,
    <div className="w-full h-40 bg-primary-50 rounded-lg flex items-center justify-center mb-4">
      <div className="w-4/5 relative">
        <div className="absolute -top-5 right-0 bg-yellow-100 text-yellow-800 rounded-full px-2 py-1 text-xs animate-pulse">
          New!
        </div>
        <div className="bg-white p-3 rounded-lg shadow-md">
          <div className="flex items-center mb-2">
            <MapPin className="w-5 h-5 text-primary mr-2" />
            <span className="font-medium">Paint Creek</span>
          </div>
          <div className="bg-gray-100 h-4 w-4/5 rounded mb-2"></div>
          <div className="flex justify-between">
            <div className="bg-gray-100 h-4 w-1/3 rounded"></div>
            <Button size="sm" variant="outline" className="h-6 text-xs py-0">Details</Button>
          </div>
        </div>
      </div>
    </div>,
    <div className="w-full h-40 bg-primary-50 rounded-lg flex items-center justify-center mb-4">
      <div className="w-4/5">
        <div className="bg-white p-3 rounded-t-lg shadow-md">
          <div className="flex items-center justify-between">
            <span className="font-medium">My Creek Lists</span>
            <Button size="sm" variant="outline" className="h-6 text-xs py-0">+ New</Button>
          </div>
        </div>
        <div className="bg-gray-50 p-3 rounded-b-lg shadow-md">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center">
              <MapPin className="w-4 h-4 text-primary mr-2" />
              <span className="text-sm">Favorite Spots</span>
            </div>
            <span className="text-xs text-gray-500">3 creeks</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Compass className="w-4 h-4 text-primary mr-2" />
              <span className="text-sm">Weekend Trip</span>
            </div>
            <span className="text-xs text-gray-500">2 creeks</span>
          </div>
        </div>
      </div>
    </div>,
    <div className="w-full h-40 bg-primary-50 rounded-lg flex items-center justify-center mb-4">
      <div className="w-4/5 text-center">
        <Fish className="text-primary w-12 h-12 mx-auto mb-2" />
        <p className="text-lg font-medium mb-1">You're all set!</p>
        <p className="text-sm text-gray-600">Explore creeks, share casts, and connect with fellow anglers</p>
      </div>
    </div>
  ];

  return illustrations[stepIndex] || null;
};

// Types for tutorial data
interface TutorialStep {
  id: number;
  tutorialId: number;
  title: string;
  content: string;
  order: number;
}

interface Tutorial {
  id: number;
  title: string;
  description: string;
  required: boolean;
  steps?: TutorialStep[];
}

interface TutorialProgress {
  userId: number;
  tutorialId: number;
  completed: boolean;
  currentStep: number;
  completedAt?: string;
}

interface OnboardingTutorialProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  autoStart?: boolean;
  tutorialId?: number;
}

export function OnboardingTutorial({
  open: externalOpen,
  onOpenChange,
  autoStart = true,
  tutorialId = 1
}: OnboardingTutorialProps = {}) {
  const [location, setLocation] = useLocation();
  const { user, isLoading: userLoading } = useUser();
  const queryClient = useQueryClient();
  const [internalOpen, setInternalOpen] = useState(autoStart);
  const [currentStep, setCurrentStep] = useState(0);
  const [skipped, setSkipped] = useState(false);
  
  // Control the open state based on props or internal state
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = (value: boolean) => {
    if (onOpenChange) {
      onOpenChange(value);
    } else {
      setInternalOpen(value);
    }
  };
  
  // Skip tutorial in specific routes
  const skipRoutes = ['/login', '/register', '/admin'];
  const shouldSkipOnRoute = skipRoutes.some(route => location.startsWith(route));

  // Tutorial data from API
  const { data: tutorial, isLoading: tutorialLoading } = useQuery({
    queryKey: ['/api/tutorials/status', tutorialId],
    queryFn: async () => {
      const response = await apiRequest(`/api/tutorials/status?tutorialId=${tutorialId}`, {
        method: 'GET'
      });
      return response;
    },
    enabled: !!user?.id && !shouldSkipOnRoute,
    retry: false,
  });

  // Update progress mutation
  const updateStepMutation = useMutation({
    mutationFn: async (step: number) => {
      return apiRequest('/api/tutorials/update-step', {
        method: 'POST',
        data: {
          tutorialId,
          step
        }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tutorials/status', tutorialId] });
    }
  });

  // Complete tutorial mutation
  const completeTutorialMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('/api/tutorials/complete', {
        method: 'POST',
        data: {
          tutorialId
        }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tutorials/status', tutorialId] });
    }
  });

  // Skip tutorial mutation
  const skipTutorialMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('/api/tutorials/skip', {
        method: 'POST',
        data: {
          tutorialId
        }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tutorials/status', tutorialId] });
    }
  });

  useEffect(() => {
    // Only show tutorial to authenticated users who haven't completed it
    if (user?.id && tutorial && tutorial.hasOwnProperty('completed') && !tutorial.completed && !shouldSkipOnRoute && !skipped) {
      setOpen(true);
      setCurrentStep(tutorial.currentStep || 0);
    } else {
      setOpen(false);
    }
  }, [user, tutorial, shouldSkipOnRoute, skipped]);

  // Handle next step
  const handleNext = () => {
    const nextStep = currentStep + 1;
    setCurrentStep(nextStep);
    
    // Update progress in the backend
    updateStepMutation.mutate(nextStep);
    
    // If it's the last step, mark as completed
    if (nextStep >= 4) {
      completeTutorialMutation.mutate();
      setOpen(false);
    }
  };

  // Handle previous step
  const handlePrevious = () => {
    const prevStep = Math.max(0, currentStep - 1);
    setCurrentStep(prevStep);
    updateStepMutation.mutate(prevStep);
  };

  // Handle skip
  const handleSkip = () => {
    setSkipped(true);
    setOpen(false);
    skipTutorialMutation.mutate();
  };

  // Tutorial content
  const tutorialSteps = [
    {
      title: "Welcome to Creek Scout",
      content: "Your gateway to exploring creek data, connecting with fellow anglers, and sharing your fishing experiences. Let's get you familiar with the platform!"
    },
    {
      title: "Navigation & Features",
      content: "Explore creeks in your area, check water conditions, browse the latest casts from the community, and access your personalized content through the sidebar."
    },
    {
      title: "Favoriting Creeks",
      content: "Add creeks to your favorites for quick access. Favorite creeks appear on your homepage and update in real-time with the latest conditions."
    },
    {
      title: "Collections & Organization",
      content: "Create collections to organize creeks for different trips or purposes. Add notes, share with friends, and plan your fishing adventures."
    },
    {
      title: "Ready to Explore",
      content: "You're all set! Start exploring creeks, sharing your catches, and connecting with the community. Happy fishing!"
    }
  ];

  if (userLoading || tutorialLoading || shouldSkipOnRoute) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {tutorialSteps[currentStep]?.title || "Creek Scout Tutorial"}
          </DialogTitle>
          <DialogDescription>
            Step {currentStep + 1} of {tutorialSteps.length}
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4">
          <TutorialIllustration stepIndex={currentStep} />
          <p className="text-sm text-gray-700">{tutorialSteps[currentStep]?.content}</p>
          
          <div className="mt-6">
            <Progress value={((currentStep + 1) / tutorialSteps.length) * 100} className="h-2" />
          </div>
        </div>
        
        <DialogFooter className="flex justify-between items-center">
          <div>
            <Button 
              variant="ghost" 
              onClick={handleSkip}
              className="text-gray-500"
            >
              Skip Tutorial
            </Button>
          </div>
          <div className="flex gap-2">
            {currentStep > 0 && (
              <Button 
                variant="outline" 
                onClick={handlePrevious}
                disabled={updateStepMutation.isPending}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
            )}
            <Button 
              onClick={handleNext}
              disabled={updateStepMutation.isPending || completeTutorialMutation.isPending}
            >
              {updateStepMutation.isPending || completeTutorialMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
              ) : (
                <>
                  {currentStep === tutorialSteps.length - 1 ? 'Finish' : 'Next'}
                  {currentStep < tutorialSteps.length - 1 && <ChevronRight className="w-4 h-4 ml-1" />}
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}