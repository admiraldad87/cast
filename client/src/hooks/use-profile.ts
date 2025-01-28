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
          console.log("User in useProfile:", user);
          const res = await fetch("/api/creators/profile", {
            credentials: "include",
            headers: {
              "Accept": "application/json"
            }
          credentials: "include",
        });
        console.log("Profile API response status:", res.status);
       const responseText = await res.text();
        console.log("Raw response:", responseText);

      
        if (res.status === 404) {
          console.log("No profile found");
          return null;
        }

        if (!res.ok) {
           throw new Error(responseText);
        }

      const data = JSON.parse(responseText);
        console.log("Parsed profile data:", data);
        return data;
      } catch (error) {
        console.error("Profile fetch error:", error);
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