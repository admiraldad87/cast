import { ReactNode } from 'react';
import LeftSidebar from '../sidebars/left-sidebar';
import RightSidebar from '../sidebars/right-sidebar';
import MainHeader from './main-header';

interface MainLayoutProps {
  children: ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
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