import { useUser } from '@/hooks/use-user';
import { useLocation } from 'wouter';
import AdminLayout from '@/components/admin/layout';
import UserManagement from '@/components/admin/user-management';

export default function AdminUsers() {
  const { user, isLoading } = useUser();
  const [, setLocation] = useLocation();

  // Redirect non-admin users
  if (!isLoading && (!user || !user.isAdmin)) {
    setLocation(`/login?ref=${encodeURIComponent('/admin/users')}`);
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
          <h1 className="text-2xl font-bold mb-2">User Management</h1>
          <p className="text-muted-foreground">
            Manage user accounts, permissions, and access control.
          </p>
        </div>
        <div className="bg-white rounded-lg border border-orange-200/40 p-6">
          <UserManagement />
        </div>
      </div>
    </AdminLayout>
  );
}