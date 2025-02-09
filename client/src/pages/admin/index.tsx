import { useUser } from '@/hooks/use-user';
import { useLocation } from 'wouter';
import AdminLayout from '@/components/admin/layout';
import { Card } from '@/components/ui/card';
import { Users, Video, Tag, Menu } from 'lucide-react';
import { Link } from 'wouter';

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

  const adminModules = [
    {
      title: 'User Management',
      description: 'Manage user accounts and permissions',
      icon: Users,
      href: '/admin/users'
    },
    {
      title: 'Creator Management',
      description: 'Manage content creators and their profiles',
      icon: Video,
      href: '/admin/creators'
    },
    {
      title: 'Category Management',
      description: 'Manage content categories',
      icon: Tag,
      href: '/admin/categories'
    },
    {
      title: 'Menu Management',
      description: 'Manage navigation menus',
      icon: Menu,
      href: '/admin/menu'
    }
  ];

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold mb-2">Administration Panel</h1>
          <p className="text-muted-foreground">
            Welcome to the admin dashboard. Select a module below to manage your site.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {adminModules.map((module) => (
            <Link key={module.href} href={module.href}>
              <Card className="p-6 hover:shadow-md transition-shadow cursor-pointer h-full bg-white border-orange-200/40">
                <div className="flex flex-col h-full">
                  <module.icon className="h-8 w-8 text-primary mb-4" />
                  <h2 className="text-lg font-semibold mb-2">{module.title}</h2>
                  <p className="text-muted-foreground text-sm">{module.description}</p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}