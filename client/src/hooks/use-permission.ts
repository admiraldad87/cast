import { useUser } from '@/hooks/use-user';
import { useQuery } from '@tanstack/react-query';

export function usePermission(permissionName: string) {
  const { user } = useUser();

  const { data: permissions } = useQuery({
    queryKey: ['/api/admin/permissions'],
    enabled: !!user,
  });

  if (!user || !permissions) return false;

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
    adminAccess: permission.adminAccess,
    userAccess: permission.userAccess
  });

  // Admin should have access if adminAccess is true
  if (user.isAdmin && permission.adminAccess) return true;

  // Non-admin users should have access if userAccess is true
  if (!user.isAdmin && permission.userAccess) return true;

  return false;
}