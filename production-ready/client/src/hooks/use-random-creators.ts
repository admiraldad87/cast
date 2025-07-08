import { useQuery } from "@tanstack/react-query";

export type RandomCreator = {
  id: number;
  creator_channel_name: string;
  creator_channel_description: string;
  creator_type: string;
  avatarUrl: string;
  level: number;
  followerCount: number;
  castCount: number;
  owner: {
    id: number;
    username: string;
    avatarUrl: string;
  } | null;
};

export function useRandomCreators(limit = 5) {
  const { data, isLoading, error, refetch } = useQuery<RandomCreator[]>({
    queryKey: ["/api/creators/random", limit],
    queryFn: async ({ queryKey }) => {
      const [, requestedLimit] = queryKey;
      const response = await fetch(`/api/creators/random?limit=${requestedLimit}`);
      if (!response.ok) {
        throw new Error("Failed to fetch random creators");
      }
      return response.json();
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  return {
    creators: data || [],
    isLoading,
    error,
    refetch
  };
}

export function useTopCreators(limit = 5) {
  const { data, isLoading, error } = useQuery<RandomCreator[]>({
    queryKey: ["/api/creators/top", limit],
    queryFn: async ({ queryKey }) => {
      const [, requestedLimit] = queryKey;
      const response = await fetch(`/api/creators/top?limit=${requestedLimit}`);
      if (!response.ok) {
        throw new Error("Failed to fetch top creators");
      }
      return response.json();
    },
    staleTime: 1000 * 60 * 15, // 15 minutes
  });

  return {
    creators: data || [],
    isLoading,
    error
  };
}