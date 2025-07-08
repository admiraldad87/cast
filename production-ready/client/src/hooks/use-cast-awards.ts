import { useQuery } from '@tanstack/react-query';

/**
 * Hook to fetch awards for a specific cast
 * @param castId The ID of the cast to fetch awards for
 * @returns Awards data and loading state
 */
export function useCastAwards(castId: number) {
  return useQuery({
    queryKey: [`/api/awards/cast/${castId}`],
    queryFn: async () => {
      if (!castId) return [];
      const response = await fetch(`/api/awards/cast/${castId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch cast awards');
      }
      return response.json();
    },
    enabled: !!castId, // Only run the query if we have a castId
  });
}