import { useUser } from '@/hooks/use-user';
import { useLocation } from 'wouter';
import AdminLayout from '@/components/admin/layout';

export default function AdminPage() {
  const { user, isLoading } = useUser();
  const [, setLocation] = useLocation();

  // Redirect non-admin users
  if (!isLoading && (!user || !user.isAdmin)) {
    setLocation(`/login?ref=${encodeURIComponent('/admin')}`);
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
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-6">Administration Panel</h1>
      </div>
    </AdminLayout>
  );
}