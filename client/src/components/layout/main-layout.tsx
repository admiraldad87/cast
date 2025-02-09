import { ReactNode } from 'react';
import LeftSidebar from '../sidebars/left-sidebar';
import RightSidebar from '../sidebars/right-sidebar';
import MainHeader from './main-header';
import Clock from '../svg/Clock';
import LayoutGrid from '../svg/LayoutGrid';
import List from '../svg/List';
import Shuffle from '../svg/Shuffle';

interface MainLayoutProps {
  children: ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="min-h-screen relative">
      {/* Nature-themed animated background */}
      <div className="fixed inset-0 pointer-events-none select-none text-[#4D9395]/20 overflow-hidden -z-10">
        {Array.from({ length: 25 }, (_, i) => ({
          id: i,
          Element: [Clock, LayoutGrid, List, Shuffle][Math.floor(Math.random() * 4)],
          position: {
            top: `${Math.random() * 100}%`,
            left: `${Math.random() * 100}%`,
          },
          size: 16 + Math.random() * 64,
          delay: Math.random() * 2,
          duration: 0.3 + Math.random() * 0.7,
        })).map(({ id, Element, position, size }) => (
          <div
            key={id}
            style={{
              position: 'absolute',
              ...position,
              opacity: 0,
            }}
            className="motion-safe:animate-fade-in transition-all duration-500 transform-gpu"
          >
            <Element style={{ width: size, height: size }} />
          </div>
        ))}
      </div>
      <MainHeader />
      <div className="flex flex-col lg:flex-row">
        <div className="hidden lg:block lg:w-64 lg:flex-shrink-0">
          <div className="sticky top-0 h-[calc(100vh-4rem)] overflow-y-auto">
            <LeftSidebar />
          </div>
        </div>

        <main className="flex-1 p-4 lg:p-6">
          <div className="rounded-xl max-w-7xl mx-auto">
            {children}
          </div>
        </main>

        <div className="hidden lg:block lg:w-64 lg:flex-shrink-0">
          <div className="sticky top-0 h-[calc(100vh-4rem)] overflow-y-auto">
            <RightSidebar />
          </div>
        </div>
      </div>
    </div>
  );
}