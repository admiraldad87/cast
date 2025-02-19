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
      
        if (res.status === 404) {
          return null;
        }

        if (!res.ok) {
           throw new Error(responseText);
        }

        const data = JSON.parse(responseText);
        return data;
      } catch (error) {
        // Silently handle the error since this is expected for non-authenticated users
        throw error;
      }
    },
    enabled: !!user,
      retry: 1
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
  };}