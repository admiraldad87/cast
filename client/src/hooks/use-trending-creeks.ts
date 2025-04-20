
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function useTrendingCreeks() {
  return useQuery({
    queryKey: ['/api/creeks/trending'],
    queryFn: () => api.get('/api/creeks/trending'),
    refetchInterval: 300000, // Refetch every 5 minutes
  });
}
