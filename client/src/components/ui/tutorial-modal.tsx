import * as React from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { ArrowRight, X } from "lucide-react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useToast } from "@/hooks/use-toast"
import type { Tutorial, TutorialStepData } from "../../../shared/schema"
import * as Icons from "lucide-react"

interface TutorialModalProps {
  tutorial: Tutorial & { steps?: TutorialStepData[] };
  onClose: () => void;
  isVisible: boolean;
}

export function TutorialModal({ tutorial, onClose, isVisible }: TutorialModalProps) {
  const [currentStep, setCurrentStep] = React.useState(0)
  const { toast } = useToast()
  const queryClient = useQueryClient()

  // Get tutorial progress
  const { data: tutorialProgress } = useQuery({
    queryKey: ['/api/tutorials', tutorial.id, 'progress'],
    enabled: isVisible,
  });

  // Complete tutorial mutation
  const completeTutorial = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/tutorials/${tutorial.id}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) {
        const error = await response.text();
        throw new Error(error);
      }
      return response.json();
    },
    onSuccess: (data) => {
      if (data.reward) {
        toast({
          title: "Congratulations! 🎉",
          description: `You've earned ${data.reward} Bass Coins!`,
        });
      }
      queryClient.invalidateQueries({ queryKey: ['/api/tutorials'] });
      onClose();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to complete tutorial. Please try again.",
        variant: "destructive",
      });
    },
  });

  if (!tutorial.steps || tutorial.steps.length === 0) {
    return null;
  }

  const totalSteps = tutorial.steps.length;
  const progressValue = ((currentStep + 1) / totalSteps) * 100;
  const currentTutorialStep = tutorial.steps[currentStep];

  const handleNext = async () => {
    if (currentStep === totalSteps - 1) {
      completeTutorial.mutate();
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  };

  if (!isVisible) return null;

  // Get the icon component from lucide-react
  const StepIcon = currentTutorialStep.icon ? Icons[currentTutorialStep.icon as keyof typeof Icons] : null;

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-lg mx-4"
      >
        <Card className="border-2 shadow-lg">
          <CardHeader className="relative pb-2">
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-2"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </Button>
            <Progress value={progressValue} className="mb-2" />
            <CardTitle className="text-2xl flex items-center gap-2">
              {StepIcon && <StepIcon className="h-6 w-6 text-primary" />}
              {currentTutorialStep.title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg text-muted-foreground">
              {currentTutorialStep.content}
            </p>
          </CardContent>
          <CardFooter className="flex justify-between">
            <Button
              variant="ghost"
              onClick={onClose}
            >
              Skip Tutorial
            </Button>
            <Button
              onClick={handleNext}
              className="gap-2"
              variant={currentStep === totalSteps - 1 ? "default" : "default"}
              style={{
                backgroundColor: currentStep === totalSteps - 1 ? "#f97316" : undefined,
                color: currentStep === totalSteps - 1 ? "white" : undefined
              }}
            >
              {currentStep === totalSteps - 1 ? (
                <>
                  Claim {tutorial.totalReward} Bass Coins
                  <ArrowRight className="h-4 w-4" />
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </CardFooter>
        </Card>
      </motion.div>
    </div>
  );
}