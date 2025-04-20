
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function useTrendingCreeks() {
  return useQuery({
    queryKey: ['/api/trending-creeks-alt'],
    queryFn: () => api.get('/trending-creeks-alt'),
    refetchInterval: 300000, // Refetch every 5 minutes
  });
}
