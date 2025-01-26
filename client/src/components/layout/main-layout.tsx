import { ReactNode } from 'react';
import LeftSidebar from '../sidebars/left-sidebar';
import RightSidebar from '../sidebars/right-sidebar';
import MainHeader from './main-header';

interface MainLayoutProps {
  children: ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="min-h-screen bg-white">
      <MainHeader />
      <div className="flex">
        <LeftSidebar />
        <main className="flex-1 p-6 bg-white">
          <div className="rounded-xl shadow-lg">{children}</div>
        </main>
        <RightSidebar />
      </div>
    </div>
  );
}