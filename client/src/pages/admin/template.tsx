/** @jsxImportSource react */
import { useUser } from '@/hooks/use-user';
import { useLocation } from 'wouter';
import { Loader2 } from 'lucide-react';

export default function AdminTemplate() {
  const { user, isLoading } = useUser();
  const [, setLocation] = useLocation();

  // Redirect non-admin users
  if (!isLoading && (!user || !user.isAdmin)) {
    setLocation(`/login?ref=${encodeURIComponent('/admin/template')}`);
    return null;
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Template Admin Page</h1>
          <p className="text-muted-foreground">
            This is a blank template page for admin functionality.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-orange-200/40">
        <div className="p-6">
          {/* Main content goes here */}
          <div className="min-h-[300px] flex items-center justify-center">
            <p className="text-muted-foreground">Template content area</p>
          </div>
        </div>
      </div>
    </div>
  );
}