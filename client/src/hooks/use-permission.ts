import { useUser } from '@/hooks/use-user';
import { useQuery } from '@tanstack/react-query';

interface Permission {
  id: number;
  name: string;
  description: string;
  type: 'page' | 'feature' | 'resource' | 'menu' | 'individual';
  adminAccess: boolean;
  creatorAccess: boolean;
  userAccess: boolean;
  guestAccess: boolean;
}

interface User {
  id: number;
  isAdmin: boolean;
  role: 'admin' | 'creator' | 'user' | 'guest';
}

export function usePermission(permissionName: string) {
  const { user } = useUser<User>();

  const { data: permissions } = useQuery<Permission[]>({
    queryKey: ['/api/admin/permissions'],
    enabled: !!user,
  });

  if (!user || !permissions) return false;

  // Admin bypass - always allow access for admins
  if (user.isAdmin) return true;

  // Find the requested permission
  const permission = permissions.find((p) => p.name === permissionName);
  if (!permission) {
    console.log(`Permission ${permissionName} not found`);
    return false;
  }

  console.log('Permission check:', {
    permissionName,
    permission,
    isAdmin: user.isAdmin,
    userAccess: permission.userAccess
  });

  // Non-admin users should have access if userAccess is true
  return permission.userAccess;
}