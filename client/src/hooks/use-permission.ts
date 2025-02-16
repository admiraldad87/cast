import { useUser } from '@/hooks/use-user';
import { useQuery } from '@tanstack/react-query';

export function usePermission(permissionName: string) {
  const { user } = useUser();

  const { data: permissions } = useQuery({
    queryKey: ['/api/admin/permissions'],
    enabled: !!user,
  });

  if (!user || !permissions) return false;

  // Admin users should have access to all features
  if (user.isAdmin) return true;

  // Find the requested permission
  const permission = permissions.find((p: any) => p.name === permissionName);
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