import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Coins, Gift, Users, Calendar, ArrowRight, X } from "lucide-react"
import { useQuery } from "@tanstack/react-query"
import { useToast } from "@/hooks/use-toast"

const TUTORIAL_STEPS = [
  {
    title: "Welcome to Bass Coins!",
    description: "Earn rewards for engaging with our fishing community.",
    icon: Coins,
    highlight: "bassCoinsDisplay",
  },
  {
    title: "Daily Activities",
    description: "Complete daily activities to earn Bass Coins. Watch your streak grow!",
    icon: Calendar,
    highlight: "dailyActivities",
  },
  {
    title: "Follow Creators",
    description: "Follow your favorite fishing content creators to earn Bass Coins.",
    icon: Users,
    highlight: "creatorsSection",
  },
  {
    title: "Claim Your Reward",
    description: "You've earned your first Bass Coins! Keep engaging to earn more rewards.",
    icon: Gift,
    rewardAmount: 300,
    highlight: "claimReward",
  },
]

export function BassCoinsOnboarding() {
  const [currentStep, setCurrentStep] = React.useState(0)
  const [isVisible, setIsVisible] = React.useState(true)
  const { toast } = useToast()

  // Check if user has completed onboarding and is authenticated
  const { data: user } = useQuery({
    queryKey: ["/api/user"],
    queryFn: async () => {
      const response = await fetch("/api/user");
      if (!response.ok) throw new Error("Failed to fetch user");
      return response.json();
    },
  });

  // Check if user has completed onboarding
  const { data: onboardingStatus } = useQuery({
    queryKey: ["/api/user/onboarding-status"],
    queryFn: async () => {
      const response = await fetch("/api/user/onboarding-status");
      if (!response.ok) throw new Error("Failed to fetch onboarding status");
      return response.json();
    },
  });

  // If user is not authenticated, not verified, or has completed onboarding, don't show the tutorial
  if (!user || user.role === 'guest' || !onboardingStatus?.emailVerified || onboardingStatus?.completed) {
    return null;
  }

  const currentTutorialStep = TUTORIAL_STEPS[currentStep]
  const progress = ((currentStep + 1) / TUTORIAL_STEPS.length) * 100

  const handleNext = async () => {
    if (currentStep === TUTORIAL_STEPS.length - 1) {
      try {
        // Mark tutorial as completed and grant initial reward
        const response = await fetch("/api/user/complete-onboarding", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        });

        if (!response.ok) {
          const error = await response.text();
          throw new Error(error);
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
          description: error.message || "Failed to complete onboarding. Please try again.",
          variant: "destructive",
        });
      }
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  }

  const handleSkip = () => {
    setIsVisible(false);
  }

  if (!isVisible) return null;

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
              onClick={handleSkip}
            >
              <X className="h-4 w-4" />
            </Button>
            <Progress value={progress} className="mb-2" />
            <CardTitle className="text-2xl flex items-center gap-2">
              {React.createElement(currentTutorialStep.icon, {
                className: "h-6 w-6 text-primary"
              })}
              {currentTutorialStep.title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg text-muted-foreground">
              {currentTutorialStep.description}
            </p>
          </CardContent>
          <CardFooter className="flex justify-between">
            <Button
              variant="ghost"
              onClick={handleSkip}
            >
              Skip Tutorial
            </Button>
            <Button
              onClick={handleNext}
              className="gap-2"
              variant={currentStep === TUTORIAL_STEPS.length - 1 ? "default" : "default"}
              style={{
                backgroundColor: currentStep === TUTORIAL_STEPS.length - 1 ? "#f97316" : undefined,
                color: currentStep === TUTORIAL_STEPS.length - 1 ? "white" : undefined
              }}
            >
              {currentStep === TUTORIAL_STEPS.length - 1 ? (
                <>
                  Claim {TUTORIAL_STEPS[3].rewardAmount} Bass Coins
                  <Gift className="h-4 w-4" />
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
  )
}