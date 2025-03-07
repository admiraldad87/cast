import { ReactNode } from 'react';
import { useUser } from '@/hooks/use-user';
import { useLocation } from 'wouter';
import AdminLayout from './layout';

interface AdminRouteProps {
  children: ReactNode;
  title?: string;
  description?: string;
}

export default function AdminRoute({ children, title, description }: AdminRouteProps) {
  const { user, isLoading } = useUser();
  const [currentLocation, setLocation] = useLocation();

  // Redirect non-admin users to login
  if (!isLoading && (!user || !user.isAdmin)) {
    setLocation(`/login?ref=${encodeURIComponent(currentLocation)}`);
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
    <AdminLayout title={title} description={description}>
      {children}
    </AdminLayout>
  );
}