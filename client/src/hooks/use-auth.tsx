import { useUser } from "@/hooks/use-user";

export function useAuth() {
  const { user, isLoading } = useUser();
  
  return {
    user,
    isLoading,
    isAuthenticated: !!user,
  };
}