import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useUser } from "./use-user";
import type { Creator } from "@db/schema";

export function useProfile() {
  const queryClient = useQueryClient();
  const { user } = useUser();

  const { data: profile, isLoading } = useQuery<Creator | null>({
    queryKey: [`/api/creators/profile`],
    queryFn: async () => {
      try {
        const res = await fetch("/api/creators/profile", {
          credentials: "include",
          headers: {
            "Accept": "application/json"
          }
        });

        if (res.status === 404) {
          console.log("No creator profile found for user:", user?.id);
          return null;
        }

        if (!res.ok) {
          throw new Error(`Failed to fetch profile: ${res.status} ${res.statusText}`);
        }

        const data = await res.json();
        console.log("Profile data loaded:", {
          hasProfile: !!data,
          userId: user?.id,
          ownerId: data?.owner_id,
          creatorName: data?.creator_channel_name
        });
        return data;
      } catch (error) {
        console.error("Profile fetch error:", {
          error,
          userId: user?.id
        });
        throw error;
      }
    },
    enabled: !!user,
    retry: (failureCount, error: any) => {
      // Don't retry on 404s
      if (error?.message?.includes('404')) {
        return false;
      }
      // Retry other errors up to 3 times
      return failureCount < 3;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000)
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