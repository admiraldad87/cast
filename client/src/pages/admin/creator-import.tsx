import React from 'react';
import AdminLayout from '@/components/admin/layout';
import CreatorImport from '@/components/admin/creator-import';
import { Helmet } from 'react-helmet';

export default function CreatorImportPage() {
  return (
    <AdminLayout>
      <Helmet>
        <title>Import Creators - OurCasts Admin</title>
      </Helmet>
      <CreatorImport />
    </AdminLayout>
  );
}