import CreatorManagement from '@/components/admin/creator-management';
import AdminLayout from '@/components/admin/layout';
import { useUser } from '@/hooks/use-user';
import { useLocation } from 'wouter';

export default function AdminCreators() {
  const { user, isLoading } = useUser();
  const [, setLocation] = useLocation();

  // Redirect non-admin users
  if (!isLoading && (!user || !user.isAdmin)) {
    setLocation(`/login?ref=${encodeURIComponent('/admin/creators')}`);
    return null;
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold mb-2">Creator Management</h1>
          <p className="text-muted-foreground">
            Manage content creator profiles and their associated content.
          </p>
        </div>
        <div className="bg-white rounded-lg border border-orange-200/40 p-6">
          <CreatorManagement />
        </div>
      </div>
    </AdminLayout>
  );
}