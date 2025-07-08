import { useQuery } from '@tanstack/react-query';
import { Creek } from '@db/schema';

type PopularCreekResult = {
  creek: Creek & { 
    county: { 
      id: number; 
      countyName: string; 
      stateName: string; 
    } | null;
    favoriteCount: number;
  };
  favoriteCount: number;
};

export const usePopularCreeks = (limit: number = 3) => {
  return useQuery({
    queryKey: ['/api/creek-favorites/popular', limit],
    queryFn: async () => {
      const response = await fetch(`/api/creek-favorites/popular?limit=${limit}`);
      if (!response.ok) {
        throw new Error('Failed to fetch popular creeks');
      }
      return response.json() as Promise<PopularCreekResult[]>;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};