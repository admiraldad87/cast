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
    queryKey: ['/api/counties/with-creeks', selectedState],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedState) params.append('states', selectedState);
      
      const response = await fetch(`/api/counties/with-creeks${params.toString() ? `?${params.toString()}` : ''}`);
      if (!response.ok) throw new Error('Failed to fetch counties');
      
      // Get the array of counties from the response
      const countiesArray = await response.json();
      
      // Convert to expected format with counties property
      return { 
        counties: countiesArray.map((county: any) => ({
          id: county.id,
          countyName: county.county_name,
          stateName: county.state_name,
          stateCode: county.state_code
        }))
      };
    },
    staleTime: 5 * 60 * 1000, // 5 minutes cache
  });
}