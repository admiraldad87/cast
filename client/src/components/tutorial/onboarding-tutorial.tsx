import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Heart, MapPin, BarChart, Filter, MessageCircle, Award } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';

// Define the tutorial steps
const tutorialSteps = [
  {
    id: 1,
    title: 'Welcome to Creek Monitor!',
    content: 'This short tutorial will help you get started with our platform. We\'ll show you how to track creek conditions, save your favorite spots, and join our fishing community.',
    icon: null,
  },
  {
    id: 2,
    title: 'Finding Creeks',
    content: 'Use the "Explore Creeks" page to discover creeks in your area. You can filter by location, water level, and more to find the perfect fishing spot.',
    icon: <Filter className="h-12 w-12 text-primary mb-2" />,
  },
  {
    id: 3,
    title: 'Understanding Creek Data',
    content: 'Each creek shows real-time data from USGS including water depth, flow rate, and condition indicators. The colored icons show you at a glance if conditions are normal, high, or low.',
    icon: <BarChart className="h-12 w-12 text-primary mb-2" />,
  },
  {
    id: 4,
    title: 'Saving Favorites',
    content: 'Click the heart icon on any creek to add it to your favorites. Your favorite creeks will appear on your homepage for quick access.',
    icon: <Heart className="h-12 w-12 text-primary mb-2" />,
  },
  {
    id: 5,
    title: 'Viewing Detailed Information',
    content: 'Click "Details" on any creek card to see comprehensive data, including historical charts and trend information. This helps you plan your fishing trips effectively.',
    icon: <MapPin className="h-12 w-12 text-primary mb-2" />,
  },
  {
    id: 6,
    title: 'Joining the Community',
    content: 'Add comments to creeks, follow other anglers, and share your experiences through "Casts". Engage with the community to discover new tips and fishing spots.',
    icon: <MessageCircle className="h-12 w-12 text-primary mb-2" />,
  },
  {
    id: 7,
    title: 'Earning Bass Coins',
    content: 'As you use the platform, you\'ll earn Bass Coins that can be used for special features. Complete tutorials like this one, add comments, and engage with content to earn more!',
    icon: <Award className="h-12 w-12 text-primary mb-2" />,
  },
];

interface OnboardingTutorialProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  autoStart?: boolean;
  tutorialId?: number;
}

const OnboardingTutorial: React.FC<OnboardingTutorialProps> = ({
  open: externalOpen,
  onOpenChange,
  autoStart = false,
  tutorialId = 1, // Default to the onboarding tutorial
}) => {
  const [open, setOpen] = useState<boolean>(externalOpen || autoStart);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [completed, setCompleted] = useState<boolean>(false);
  const { toast } = useToast();
  const { user } = useUser();
  const queryClient = useQueryClient();

  // Control open state from props
  useEffect(() => {
    if (externalOpen !== undefined) {
      setOpen(externalOpen);
    }
  }, [externalOpen]);

  // Handle dialog closed
  const handleOpenChange = (open: boolean) => {
    setOpen(open);
    if (onOpenChange) {
      onOpenChange(open);
    }
    
    // If closing without completing, mark as skipped
    if (!open && !completed && currentStep > 0) {
      skipTutorialMutation.mutate();
    }
  };

  // Mark tutorial as completed
  const completeTutorialMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/tutorials/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tutorialId }),
      });
      
      if (!response.ok) throw new Error('Failed to complete tutorial');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: '🎉 Tutorial Completed!',
        description: 'You\'ve earned 50 Bass Coins for completing this tutorial.',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/user/bass-coins'] });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to record tutorial completion. Please try again.',
        variant: 'destructive',
      });
    },
  });

  // Mark tutorial as skipped
  const skipTutorialMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/tutorials/skip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tutorialId }),
      });
      
      if (!response.ok) throw new Error('Failed to skip tutorial');
      return response.json();
    },
    onSuccess: () => {
      // No toast for skipping
    },
    onError: () => {
      // Silent error for skipping
    },
  });

  // Next step handler
  const handleNext = () => {
    if (currentStep < tutorialSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      // Complete the tutorial
      setCompleted(true);
      completeTutorialMutation.mutate();
      setTimeout(() => {
        setOpen(false);
        if (onOpenChange) {
          onOpenChange(false);
        }
      }, 1000);
    }
  };

  // Previous step handler
  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  // Skip tutorial handler
  const handleSkip = () => {
    skipTutorialMutation.mutate();
    setOpen(false);
    if (onOpenChange) {
      onOpenChange(false);
    }
  };

  // Calculate progress percentage
  const progress = ((currentStep + 1) / tutorialSteps.length) * 100;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{tutorialSteps[currentStep].title}</DialogTitle>
          <DialogDescription>
            {/* Progress indicator */}
            <div className="my-2">
              <Progress value={progress} className="h-2" />
              <div className="text-xs text-right mt-1 text-muted-foreground">
                Step {currentStep + 1} of {tutorialSteps.length}
              </div>
            </div>
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          {/* Center icon if present */}
          {tutorialSteps[currentStep].icon && (
            <div className="flex justify-center mb-4">
              {tutorialSteps[currentStep].icon}
            </div>
          )}
          
          {/* Step content */}
          <p className="text-center px-2">
            {tutorialSteps[currentStep].content}
          </p>
        </div>

        <DialogFooter className="flex justify-between">
          <div className="flex gap-2">
            {currentStep > 0 && (
              <Button 
                variant="outline" 
                onClick={handlePrevious}
                disabled={currentStep === 0}
              >
                Previous
              </Button>
            )}
            {currentStep === 0 && (
              <Button variant="outline" onClick={handleSkip}>
                Skip Tutorial
              </Button>
            )}
          </div>
          <Button onClick={handleNext}>
            {currentStep < tutorialSteps.length - 1 ? 'Next' : 'Complete'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default OnboardingTutorial;