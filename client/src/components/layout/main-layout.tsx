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
      <div className="flex flex-col lg:flex-row">
        <div className="hidden lg:block lg:max-w-[220px] lg:flex-shrink-0">
          <div className="sticky top-0 h-[calc(100vh-4rem)] overflow-y-auto hide-scrollbar">
            <LeftSidebar />
          </div>
        </div>

        <main className="flex-1 p-4 lg:p-6 pb-20 md:pb-4">
          <div className="rounded-xl w-full mx-auto">
            {children}
          </div>
        </main>

        <div className="hidden lg:block lg:max-w-[240px] lg:flex-shrink-0">
          <div className="sticky top-0 h-[calc(100vh-4rem)] overflow-y-auto hide-scrollbar">
            <RightSidebar />
          </div>
        </div>
      </div>
      
      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    {/* Global Debug Panel */}
      <div className="fixed bottom-4 right-4 z-50">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            const debugPanel = document.getElementById('debug-panel');
            if (debugPanel) {
              debugPanel.style.display = debugPanel.style.display === 'none' ? 'block' : 'none';
            }
          }}
        >
          Debug
        </Button>
        <div
          id="debug-panel"
          className="mt-2 p-4 bg-background border rounded-lg shadow-lg"
          style={{ display: 'none', maxWidth: '500px', maxHeight: '400px', overflow: 'auto' }}
        >
          <pre className="text-xs">
            {JSON.stringify(
              {
                pathname: window.location.pathname,
                search: window.location.search,
                pageData: props.children?.props?.data || 'No page data',
              },
              null,
              2
            )}
          </pre>
        </div>
      </div>
    </div>
  );
}
