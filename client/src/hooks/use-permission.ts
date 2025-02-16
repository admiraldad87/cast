import { useUser } from '@/hooks/use-user';
import { useQuery } from '@tanstack/react-query';

export function usePermission(permissionName: string) {
  const { user } = useUser();

  const { data: permissions } = useQuery({
    queryKey: ['/api/admin/permissions'],
    enabled: !!user,
  });

  if (!user || !permissions) return false;

  const permission = permissions.find((p: any) => p.name === permissionName);
  if (!permission) return false;

  // Check user role access
  if (user.isAdmin && permission.adminAccess) return true;
  if (!user.isAdmin && permission.userAccess) return true;

  return false;
}
