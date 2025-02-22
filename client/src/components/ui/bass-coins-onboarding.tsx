import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Coins, Calendar, Users, Gift } from "lucide-react";
import { useToast } from "./use-toast";
import { Button } from "./button";
import { Progress } from "./progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./dialog";

const TUTORIAL_STEPS = [
  {
    title: "Welcome to Bass Coins!",
    description: "Earn rewards for engaging with our fishing community.",
    icon: Coins,
  },
  {
    title: "Daily Activities",
    description: "Complete daily activities to earn Bass Coins. Watch your streak grow!",
    icon: Calendar,
  },
  {
    title: "Follow Creators",
    description: "Follow your favorite fishing content creators to earn Bass Coins.",
    icon: Users,
  },
  {
    title: "Claim Your Reward",
    description: "You've earned your first Bass Coins! Keep engaging to earn more rewards.",
    icon: Gift,
    rewardAmount: 300,
  },
];

export function BassCoinsOnboarding() {
  const [currentStep, setCurrentStep] = React.useState(0);
  const [isVisible, setIsVisible] = React.useState(true);
  const { toast } = useToast();

  const { data: user } = useQuery({
    queryKey: ["/api/user"],
    queryFn: async () => {
      const response = await fetch("/api/user");
      if (!response.ok) throw new Error("Failed to fetch user");
      return response.json();
    },
  });

  const { data: onboardingStatus } = useQuery({
    queryKey: ["/api/user/onboarding-status"],
    queryFn: async () => {
      const response = await fetch("/api/user/onboarding-status");
      if (!response.ok) throw new Error("Failed to fetch onboarding status");
      return response.json();
    },
  });

  if (!user || user.role === 'guest' || !onboardingStatus?.emailVerified || onboardingStatus?.completed) {
    return null;
  }

  const currentTutorialStep = TUTORIAL_STEPS[currentStep];
  const progress = ((currentStep + 1) / TUTORIAL_STEPS.length) * 100;

  const handleNext = async () => {
    if (currentStep === TUTORIAL_STEPS.length - 1) {
      try {
        const response = await fetch("/api/user/complete-onboarding", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        });

        if (!response.ok) {
          throw new Error(await response.text());
        }

        const result = await response.json();
        toast({
          title: "Congratulations! 🎉",
          description: `You've earned ${TUTORIAL_STEPS[3].rewardAmount} Bass Coins!`,
        });
        setIsVisible(false);
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "Failed to complete onboarding",
          variant: "destructive",
        });
      }
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  };

  return (
    <Dialog open={isVisible} onOpenChange={setIsVisible}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <currentTutorialStep.icon className="h-5 w-5" />
            {currentTutorialStep.title}
          </DialogTitle>
          <DialogDescription>{currentTutorialStep.description}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <Progress value={progress} className="w-full" />
          <div className="flex justify-end gap-2">
            {currentStep < TUTORIAL_STEPS.length - 1 ? (
              <Button onClick={handleNext}>Next</Button>
            ) : (
              <Button onClick={handleNext} className="gap-2">
                Claim {TUTORIAL_STEPS[3].rewardAmount} Bass Coins
                <Gift className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}