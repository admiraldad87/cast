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
      <div className="flex flex-col md:flex-row">
        <div className="w-full md:w-64">
          <LeftSidebar />
        </div>
        <main className="flex-1 p-4 md:p-6">
          <div className="rounded-xl">{children}</div>
        </main>
        <div className="w-full md:w-64">
          <RightSidebar />
        </div>
      </div>
    </div>
  );
}