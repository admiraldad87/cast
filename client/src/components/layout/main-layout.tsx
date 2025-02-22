import { ReactNode } from "react";
import LeftSidebar from "../sidebars/left-sidebar";
import RightSidebar from "../sidebars/right-sidebar";
import MainHeader from "./main-header";
import { TutorialModal } from "@/components/ui/tutorial-modal";
import { useQuery } from "@tanstack/react-query";
import { Tutorial, User } from "../../../shared/schema";
import {
  Trees,
  Mountain,
  Fish,
  SunMedium,
  Waves,
  Cloud,
  Bird,
  Wind,
} from "lucide-react";
import { motion } from "framer-motion";
import { useIsMobile } from "@/hooks/use-mobile";

interface MainLayoutProps {
  children: ReactNode;
}

interface ExtendedUser extends User {
  onboarding_completed?: boolean;
}

export default function MainLayout({ children }: MainLayoutProps) {
  const isMobile = useIsMobile();

  // Get user data and onboarding status
  const { data: user } = useQuery<ExtendedUser>({
    queryKey: ["/api/user"],
  });

  // Get active tutorials
  const { data: tutorials } = useQuery<(Tutorial & { completed?: boolean })[]>({
    queryKey: ["/api/tutorials"],
    select: (data) => data?.filter(t => t.status === "published" && !t.completed),
  });

  // Find onboarding tutorial
  const onboardingTutorial = tutorials?.find(t => t.isOnboarding);
  const showOnboarding = user && !user.onboarding_completed && onboardingTutorial;

  return (
    <div className="min-h-screen relative">
      <div className="fixed inset-0 pointer-events-none select-none text-[#4D9395]/20 overflow-hidden -z-10">
        {Array.from({ length: 25 }, (_, i) => ({
          id: i,
          Element: [Trees, Mountain, Fish, SunMedium, Waves, Cloud, Bird, Wind][
            Math.floor(Math.random() * 8)
          ],
          position: {
            top: `${Math.random() * 100}%`,
            left: `${Math.random() * 100}%`,
          },
          size: 16 + Math.random() * 64,
          delay: Math.random() * 2,
          duration: 0.3 + Math.random() * 0.7,
        })).map(({ id, Element, position, size, delay, duration }) => (
          <motion.div
            key={id}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              delay,
              duration,
              ease: "easeOut",
            }}
            style={{
              position: "absolute",
              ...position,
            }}
          >
            <Element style={{ width: size, height: size }} />
          </motion.div>
        ))}
      </div>
      <MainHeader />
      <div className="flex flex-col lg:flex-row">
        <div className="hidden lg:block lg:w-[243px] lg:flex-shrink-0">
          <div className="sticky top-0 h-[calc(100vh-4rem)] overflow-y-auto">
            <LeftSidebar />
          </div>
        </div>
        <main className="flex-1 p-4 lg:p-6">
          <div className="rounded-xl w-full max-w-[calc(100vw-20px)] mx-auto">
            {children}
          </div>
        </main>
        <div className="hidden lg:block lg:w-[243px] lg:flex-shrink-0">
          <div className="sticky top-0 h-[calc(100vh-4rem)] overflow-y-auto">
            <RightSidebar />
          </div>
        </div>
      </div>

      {/* Show onboarding tutorial if needed */}
      {showOnboarding && onboardingTutorial && (
        <TutorialModal
          tutorial={onboardingTutorial}
          isVisible={true}
          onClose={() => {}} // Don't allow closing onboarding
        />
      )}
    </div>
  );
}