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
    rewardAmount: 50,
    highlight: "claimReward",
  },
]

export function BassCoinsOnboarding() {
  const [currentStep, setCurrentStep] = React.useState(0)
  const [isVisible, setIsVisible] = React.useState(true)
  const { toast } = useToast()

  // Check if user has completed onboarding
  const { data: hasCompletedOnboarding } = useQuery({
    queryKey: ["/api/user/onboarding-status"],
    queryFn: async () => {
      const response = await fetch("/api/user/onboarding-status")
      if (!response.ok) throw new Error("Failed to fetch onboarding status")
      return response.json()
    },
  })

  // If user has completed onboarding, don't show the tutorial
  if (hasCompletedOnboarding?.completed) {
    return null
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
        })
        
        if (!response.ok) throw new Error("Failed to complete onboarding")
        
        toast({
          title: "Congratulations! 🎉",
          description: `You've earned ${TUTORIAL_STEPS[3].rewardAmount} Bass Coins!`,
        })
        
        setIsVisible(false)
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to complete onboarding. Please try again.",
          variant: "destructive",
        })
      }
    } else {
      setCurrentStep((prev) => prev + 1)
    }
  }

  const handleSkip = () => {
    setIsVisible(false)
  }

  if (!isVisible) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="fixed bottom-4 right-4 z-50"
    >
      <Card className="w-[400px] shadow-lg border-2">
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
          <CardTitle className="text-lg flex items-center gap-2">
            {React.createElement(currentTutorialStep.icon, {
              className: "h-5 w-5 text-primary"
            })}
            {currentTutorialStep.title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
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
          >
            {currentStep === TUTORIAL_STEPS.length - 1 ? (
              "Claim Reward"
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
  )
}
