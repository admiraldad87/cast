import { useQuery } from '@tanstack/react-query';
import type { Creek } from '@/../../db/schema';

interface SearchParams {
  query?: string;
  stateCode?: string;
  countyId?: number;
  page?: number;
  limit?: number;
}

export function useCreekSearch({ query = '', stateCode, countyId, page = 1, limit = 10 }: SearchParams = {}) {
  return useQuery<{ creeks: Creek[]; total: number; currentPage: number; totalPages: number }>({
    queryKey: ['/api/creeks/search', query, stateCode, countyId, page, limit],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (query) params.append('query', query);
      if (stateCode) params.append('stateCode', stateCode);
      if (countyId) params.append('countyId', countyId.toString());
      params.append('page', page.toString());
      params.append('limit', limit.toString());
      
      const response = await fetch(`/api/creeks/search?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to search creeks');
      return response.json();
    },
  });
}

export function useCounties(selectedState?: string) {
  return useQuery({
    queryKey: ['/api/counties', selectedState],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedState) params.append('state', selectedState);
      
      const response = await fetch(`/api/counties${params.toString() ? `?${params.toString()}` : ''}`);
      if (!response.ok) throw new Error('Failed to fetch counties');
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes cache
  });
}