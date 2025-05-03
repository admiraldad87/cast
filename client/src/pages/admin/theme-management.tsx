import React from 'react';
import AdminLayout from '@/components/layout/admin-layout';
import ThemeManager from '@/components/admin/theme-manager';
import { Helmet } from 'react-helmet';

export default function ThemeManagementPage() {
  return (
    <AdminLayout>
      <Helmet>
        <title>Theme Management | OurCasts Admin</title>
      </Helmet>
      <div className="container mx-auto p-6 max-w-4xl">
        <h1 className="text-3xl font-bold mb-8">Theme Management</h1>
        <ThemeManager />
      </div>
    </AdminLayout>
  );
}