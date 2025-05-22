import React from 'react';
import { Helmet } from 'react-helmet-async';
import NewDashboard from '@/components/admin/NewDashboard';
import AdminPageLoader from '@/components/admin/AdminPageLoader';
import CreatorManagement from '@/components/admin/creator-management';

/**
 * Creator Management Page for the new admin dashboard
 * Integrates the existing CreatorManagement component into the new dashboard structure
 */
const CreatorsManagementPage: React.FC = () => {
  console.log("🔥 CREATORS PAGE: Page is loading!");
  return (
    <NewDashboard>
      <Helmet>
        <title>Creator Management | Admin</title>
      </Helmet>
      
      <div className="container mx-auto py-6">
        <div className="flex flex-col gap-6">
          {/* Page Header */}
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold">Creator Management</h1>
              <p className="text-muted-foreground">
                Manage creator accounts, profiles, and verification requests
              </p>
            </div>
          </div>
          
          {/* Creator Management Component */}
          <div className="bg-white dark:bg-slate-800 rounded-md shadow-sm border">
            <AdminPageLoader
              isLoading={false}
              loadingMessage="Loading creator data..."
            >
              <div className="p-6">
                <CreatorManagement />
              </div>
            </AdminPageLoader>
          </div>
        </div>
      </div>
    </NewDashboard>
  );
};

export default CreatorsManagementPage;