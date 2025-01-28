import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useUser } from "./use-user";
import type { Creator } from "@db/schema";

export function useProfile() {
  const queryClient = useQueryClient();
  const { user } = useUser();

  const { data: profile, isLoading } = useQuery<Creator>({
    queryKey: [`/api/creators/profile`],
    queryFn: async () => {
      const res = await fetch("/api/creators/profile", {
        credentials: "include",
      });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    enabled: !!user,
  });

  const updateProfile = useMutation({
    mutationFn: async (data: Partial<Creator>) => {
      const res = await fetch("/api/creators/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/creators/profile"] });
    },
  });

  return {
    profile,
    isLoading,
    updateProfile: updateProfile.mutateAsync,
  };
}
