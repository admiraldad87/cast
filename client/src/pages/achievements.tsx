import React from 'react';
import MainLayout from '@/components/layout/main-layout';
import { useUser } from '@/hooks/use-user';
import { AchievementDisplay } from '@/components/achievements/achievement-display';
import { Redirect } from 'wouter';

export default function AchievementsPage() {
  const { user, isLoading } = useUser();
  
  // If user is not logged in and not loading, redirect to login
  if (!isLoading && (!user || user.id === -1)) {
    return <Redirect to="/login" />;
  }
  
  return (
    <MainLayout>
      <div className="container mx-auto py-6 px-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
          <h1 className="text-3xl font-bold mb-6 text-center">My Achievements</h1>
          
          <div className="max-w-4xl mx-auto">
            <AchievementDisplay />
          </div>
        </div>
      </div>
    </MainLayout>
  );
}