import { ReactNode } from "react";
import LeftSidebar from "../sidebars/left-sidebar";
import RightSidebar from "../sidebars/right-sidebar";
import MainHeader from "./main-header";
import { MobileBottomNav } from "./mobile-bottom-nav";
import { Button } from "@/components/ui/button";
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
import { useLocation } from "wouter";
import PageSEO from "../seo/page-seo";
interface MainLayoutProps {
  children: ReactNode;
}
export default function MainLayout({ children }: MainLayoutProps) {
  const isMobile = useIsMobile();
  const [location] = useLocation();
  
  // Check if we're on a creek detail page to hide right sidebar
  const isCreekPage = location.startsWith('/creek/');
  
  return (
    <div className="min-h-screen relative">
      <PageSEO route={location} />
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
      {/* Mobile: Stacked layout */}
      <div className="flex flex-col lg:hidden">
        <main className="flex-1 p-3 sm:p-4 pb-20">
          <div className="rounded-xl w-full mx-auto max-w-none">
            {children}
          </div>
        </main>
      </div>

      {/* Desktop: Always show sidebars */}
      <div className="hidden lg:flex lg:flex-row min-h-[calc(100vh-4rem)]">
        <div className="w-[220px] flex-shrink-0">
          <div className="sticky top-0 h-[calc(100vh-4rem)] overflow-y-auto hide-scrollbar">
            <LeftSidebar />
          </div>
        </div>

        <main className="flex-1 p-6 min-w-0">
          <div className="rounded-xl w-full mx-auto max-w-none">
            {children}
          </div>
        </main>

        {!isCreekPage && (
          <div className="w-[280px] flex-shrink-0">
            <div className="sticky top-0 h-[calc(100vh-4rem)] overflow-y-auto hide-scrollbar">
              <RightSidebar />
            </div>
          </div>
        )}
      </div>
      
      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
      
      {/* Footer */}
      <footer className="bg-gray-50 border-t border-gray-200 py-4 px-4 text-center text-sm text-gray-600">
        <div className="max-w-7xl mx-auto">
          <p className="flex items-center justify-center gap-2">
            <span>Powered by</span>
            <span className="font-semibold text-blue-600">OurCasts AI</span>
            <span>&</span>
            <span className="font-semibold text-green-600">GitHub Copilot</span>
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Built with ❤️ by the OurCasts team
          </p>
        </div>
      </footer>
    </div>
  );
}
