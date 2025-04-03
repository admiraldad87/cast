import { useQuery } from '@tanstack/react-query';

interface Award {
  id: number;
  awardType: {
    id: number;
    name: string;
    iconUrl: string;
    description?: string;
    tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  };
  count?: number;
}

/**
 * Hook to fetch a single cast by ID
 * @param castId The ID of the cast to fetch
 * @returns Cast data and loading state
 */
export function useCast(castId: number | string | undefined) {
  const parsedCastId = typeof castId === 'string' ? parseInt(castId) : castId;
  
  return useQuery({
    queryKey: [`/api/casts/${parsedCastId}`],
    queryFn: async () => {
      if (!parsedCastId) return null;
      
      const response = await fetch(`/api/casts/${parsedCastId}`);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Cast not found');
        }
        throw new Error('Failed to fetch cast');
      }
      return response.json();
    },
    enabled: !!parsedCastId, // Only run the query if we have a castId
  });
}