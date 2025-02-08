
import { useUser } from '@/hooks/use-user';
import { useLocation } from 'wouter';
import AdminLayout from '@/components/admin/layout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import UserManagement from '@/components/admin/user-management';
import CastManagement from '@/components/admin/cast-management';
import CreatorManagement from '@/components/admin/creator-management';
import CreekManagement from '@/components/admin/creek-management';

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
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-6">User Management</h1>
        <Tabs defaultValue="users" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4 h-auto">
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="casts">Casts</TabsTrigger>
            <TabsTrigger value="creators">Creators</TabsTrigger>
            <TabsTrigger value="creeks">Creeks</TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-4">
            <UserManagement />
          </TabsContent>

          <TabsContent value="casts" className="space-y-4">
            <CastManagement />
          </TabsContent>

          <TabsContent value="creators" className="space-y-4">
            <CreatorManagement />
          </TabsContent>

          <TabsContent value="creeks" className="space-y-4">
            <CreekManagement />
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
