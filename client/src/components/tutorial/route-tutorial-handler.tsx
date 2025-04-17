import { useEffect, useState } from 'react';
import { useRouteTutorials } from '@/hooks/use-route-tutorials';
import { OnboardingTutorial } from './onboarding-tutorial';

/**
 * Component that automatically shows tutorials based on the current route
 * This component should be mounted at the application root level
 */
export function RouteTutorialHandler() {
  const { tutorials, isLoading } = useRouteTutorials();
  const [activeTutorial, setActiveTutorial] = useState<number | undefined>(undefined);
  const [showTutorial, setShowTutorial] = useState(false);
  
  // When tutorials for the current route are loaded, find the first one that should auto-start
  useEffect(() => {
    if (!isLoading && tutorials.length > 0) {
      const tutorialToShow = tutorials.find(tutorial => tutorial.shouldAutoStart);
      
      if (tutorialToShow) {
        console.log(`Auto-starting tutorial "${tutorialToShow.title}" for current route`);
        setActiveTutorial(tutorialToShow.id);
        setShowTutorial(true);
      } else {
        console.log('No tutorials to auto-start on current route');
        setShowTutorial(false);
        setActiveTutorial(undefined);
      }
    } else if (!isLoading && tutorials.length === 0) {
      // Reset if no tutorials found
      setActiveTutorial(undefined);
      setShowTutorial(false);
    }
  }, [isLoading, tutorials]);
  
  // Close tutorial handler
  const handleClose = () => {
    setShowTutorial(false);
    setActiveTutorial(undefined);
  };
  
  if (!activeTutorial || !showTutorial) {
    return null;
  }
  
  return (
    <OnboardingTutorial
      open={showTutorial}
      onOpenChange={setShowTutorial}
      tutorialId={activeTutorial}
      onClose={handleClose}
      autoStart={true}
    />
  );
}