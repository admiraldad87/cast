import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useUser } from "./use-user";
import type { Creator } from "@db/schema";

export function useProfile() {
  const queryClient = useQueryClient();
  const { user } = useUser();

  const { data: profile, isLoading } = useQuery<Creator>({
    queryKey: [`/api/creators/profile`],
    queryFn: async () => {
      try {
        const res = await fetch("/api/creators/profile", {
          credentials: "include",
        });
        console.log("Profile API response status:", res.status);

        if (res.status === 404) {
          console.log("No profile found");
          return null;
        }

        if (!res.ok) {
          throw new Error(await res.text());
        }

        const data = await res.json();
        console.log("Profile data:", data);
        return data;
      } catch (error) {
        console.error("Profile fetch error:", error);
        throw error;
      }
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
