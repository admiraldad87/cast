import React from 'react';
import { Helmet } from 'react-helmet-async';
import NewDashboard from '@/components/admin/NewDashboard';
import AdminPageLoader from '@/components/admin/AdminPageLoader';
import NewUserManagement from '@/components/admin/NewUserManagement';

/**
 * User Management Page for the new admin dashboard
 * Integrates the existing UserManagement component into the new dashboard structure
 */
const UsersManagementPage: React.FC = () => {
  return (
    <NewDashboard>
      <Helmet>
        <title>User Management | Admin</title>
      </Helmet>
      
      <div className="container mx-auto py-6">
        <div className="flex flex-col gap-6">
          {/* Page Header */}
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold">User Management</h1>
              <p className="text-muted-foreground">
                Manage user accounts, roles, and permissions
              </p>
            </div>
          </div>
          
          {/* User Management Component */}
          <div className="bg-white dark:bg-slate-800 rounded-md shadow-sm border">
            <AdminPageLoader
              isLoading={false}
              loadingMessage="Loading user data..."
            >
              <div className="p-6">
                <NewUserManagement />
              </div>
            </AdminPageLoader>
          </div>
        </div>
      </div>
    </NewDashboard>
  );
};

export default UsersManagementPage;