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
          headers: {
            "Accept": "application/json"
          }
        });

        const responseText = await res.text();

        if (!res.ok) {
          console.error("Profile fetch error:", {
            status: res.status,
            statusText: res.statusText,
            responseText,
            userId: user?.id
          });
          throw new Error(responseText);
        }

        try {
          const data = JSON.parse(responseText);
          console.log("Profile data loaded:", {
            hasProfile: !!data,
            userId: user?.id,
            ownerId: data?.owner_id
          });
          return data;
        } catch (parseError) {
          console.error("Profile parse error:", {
            responseText,
            error: parseError
          });
          throw parseError;
        }
      } catch (error) {
        console.error("Profile fetch error:", {
          error,
          userId: user?.id
        });
        throw error;
      }
    },
    enabled: !!user,
    retry: 3,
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